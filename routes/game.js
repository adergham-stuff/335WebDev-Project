const express = require('express');
const router = express.Router();
const pool = require('../database/db');
const { randomInt } = require('crypto');

// Fixed sequence length for every player
const SEQUENCE_LENGTH = 1;

// Generate a random sequence using characters available on the game board.
function generateSequence(length) {
    const characters = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let sequence = '';

    for (let i = 0; i < length; i++) {
        sequence += characters[randomInt(characters.length)];
    }

    return sequence;
}

// Start a new game for an authenticated player.
router.post('/start', function (req, res, next) {
    if (!req.isAuthenticated()) {
        return res.status(401).json({
            message: 'Log in before starting a game'
        });
    }

    // Every player receives the same sequence lengths
    // to keep the leaderboard fair.
    req.session.gameUsername = generateSequence(SEQUENCE_LENGTH);
    req.session.gamePassword = generateSequence(SEQUENCE_LENGTH);

    // Store the game start time in the session for later use.
    req.session.gameStartTime = Date.now();

    return res.status(200).json({
        message: 'Game started',
        username: req.session.gameUsername,
        password: req.session.gamePassword,
        gameStartTime: req.session.gameStartTime
    });
});

// Check the player's sequences and record their completed game.
router.post('/complete', function (req, res, next) {
    if (!req.isAuthenticated()) {
        return res.status(401).json({
            message: 'Unauthorized'
        });
    }

    // Make sure the player has started a game.
    if (!req.session.gameStartTime) {
        return res.status(400).json({
            message: 'Game has not started yet'
        });
    }

    // Incorrect sequences do not stop the timer.
    if (req.body.username !== req.session.gameUsername ||
        req.body.password !== req.session.gamePassword) {
        return res.status(400).json({
            message: 'Incorrect sequence. Keep trying!'
        });
    }

    // Calculate the total game duration in milliseconds.
    const duration = Date.now() - req.session.gameStartTime;

    // Clear the completed game without destroying the player's session.
    delete req.session.gameStartTime;
    delete req.session.gameUsername;
    delete req.session.gamePassword;

    // Save the completed game using the authenticated user's ID.
    pool.query(
        'INSERT INTO login_attempts (user_id, duration_ms) VALUES ($1, $2)',
        [req.user.id, duration],
        function (err, result) {
            if (err) {
                return next(err);
            }

            return res.status(200).json({
                message: 'Game completed',
                duration: duration
            });
        }
    );
});

router.get('/stats', function (req, res, next) {
    if (!req.isAuthenticated()) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    // Query the database for the user's game stats.
    // Backticks work for multi-line strings.
    // Ranking is labeling the sub-table.
    // The inner query ranks every player's best time,
    // then the outer query selects the rank of the current user.
    pool.query(`SELECT COUNT(*)::INTEGER AS total_games,
        MIN(duration_ms) AS fastest_game,
        MAX(duration_ms) AS slowest_game,
        ROUND(AVG(duration_ms))::INTEGER AS average_game,
        (SELECT duration_ms
         FROM login_attempts
         WHERE user_id = $1
         ORDER BY completed_at DESC, id DESC
         LIMIT 1) AS latest_game,
        (SELECT rankings.user_rank
         FROM (
             SELECT user_id,
                    (RANK() OVER (ORDER BY MIN(duration_ms) ASC))::INTEGER AS user_rank
             FROM login_attempts
             GROUP BY user_id
         ) AS rankings
         WHERE rankings.user_id = $1
        ) AS user_rank
        FROM login_attempts
        WHERE user_id = $1`,
        [req.user.id], function (err, result) {
            if (err) {
                return res.status(500).json({
                    message: 'Error fetching game stats'
                });
            }

            return res.status(200).json({
                stats: result.rows[0]
            });
        });
});

// Retrieve the top 10 players based on their fastest game times.
router.get('/leaderboard', function (req, res, next) {
    pool.query(`SELECT users.username, MIN(login_attempts.duration_ms) AS best_time,
        (RANK() OVER (ORDER BY MIN(login_attempts.duration_ms) ASC))::INTEGER AS rank
        FROM login_attempts
        JOIN users ON login_attempts.user_id = users.id
        GROUP BY users.username, users.id
        ORDER BY MIN(login_attempts.duration_ms) ASC
        LIMIT 10`,
        function (err, result) {
            if (err) {
                return res.status(500).json({
                    message: 'Error fetching leaderboard'
                });
            }

            return res.status(200).json({
                leaderboard: result.rows
            });
        });
});

module.exports = router;