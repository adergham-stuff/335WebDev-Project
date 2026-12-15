const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const pool = require('../database/db'); // Import the database connection pool
const passport = require('passport');

router.post('/signup', function (req, res, next) {
    let username = req.body.username = typeof req.body.username === 'string'
        ? req.body.username.trim() : '';

    let password = req.body.password;

    // Validate the username and password.
    // Credentials are no longer restricted to lowercase letters and numbers.
    if (typeof username !== 'string' ||
        typeof password !== 'string' ||
        !username.trim() ||
        !password.trim() ||
        username.length > 50 || // Limit also defined in the table
        Buffer.byteLength(password, 'utf8') > 72 // bcrypt has a limit of 72 bytes
    ) {
        return res.status(400).json({
            message: 'Invalid username or password'
        });
    }

    // Search for the username in the database to check if it already exists.
    // LOWER makes the comparison case-insensitive without changing the username.
    pool.query('SELECT * FROM users WHERE LOWER(username) = LOWER($1)',
        [username], function (err, result) {
            if (err) {
                console.log("Unable to query SELECT");
                return next(err);
            }

            // Check if the username already exists.
            if (result.rows.length > 0) {
                return res.status(409).json({
                    message: 'Username already exists'
                });
            }

            // Hash the password before inserting the new user into the database.
            // 10 is the amount of work bcrypt will do to hash the password.
            // A higher number is more secure but also slower.
            let hashedPassword = bcrypt.hashSync(password, 10);

            pool.query(
                'INSERT INTO users (username, password_hash) VALUES ($1, $2)',
                [username, hashedPassword],
                function (err, result) {
                    if (err) {
                        // PostgreSQL error code 23505 indicates a unique violation.
                        // This can happen if two requests try to create the
                        // same username at the same time.
                        if (err.code === '23505') {
                            return res.status(409).json({
                                message: 'Username already exists'
                            });
                        }

                        console.log("Unable to query INSERT");
                        return next(err);
                    }

                    // Return a success message after creating the account.
                    return res.status(201).json({
                        message: 'User created successfully'
                    });
                }
            );
        });
});

// Authenticate the user through Passport and establish their session.
// Game sequences and times are handled separately in routes/game.js.
router.post('/login', passport.authenticate('local'),
    function (req, res, next) {
        return res.status(200).json({
            message: 'Login successful',
            user: {
                id: req.user.id,
                username: req.user.username
            }
        });
});

// Allows the results page to identify the currently logged-in user.
router.get('/session', function (req, res, next) {
    // Check if the user is authenticated through their session
    // without checking the password again.
    if (req.isAuthenticated()) {
        return res.status(200).json({
            message: 'User is authenticated',
            user: {
                id: req.user.id,
                username: req.user.username
            }
        });
    } else {
        return res.status(401).json({
            message: 'User is not authenticated'
        });
    }
});

// End the session only when the player chooses to log out.
router.post('/logout', function (req, res, next) {
    req.logout(function (err) {
        if (err) {
            return next(err);
        }

        // Destroy the session on the server side.
        req.session.destroy(function (err) {
            if (err) {
                return next(err);
            }

            // Clear the session cookie on the client side.
            res.clearCookie('connect.sid');

            return res.status(200).json({
                message: 'Logout successful'
            });
        });
    });
});

module.exports = router; // Export the router for use in other modules