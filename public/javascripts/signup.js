import React from 'react';
import { createRoot } from 'react-dom/client';

// Form logic is based on Node6-Render/public/javascripts/madlibs.js
// (and Node3-Form form.js).
// The page layout (Bootstrap form-signin) is from
// Node5-Authentication/public/signup.html.
const SignupComponent = () => {
  const [formData, setFormData] = React.useState({ username: '', password: '' });
  const [message, setMessage] = React.useState('');
  const [success, setSuccess] = React.useState(false);
  const [passwordVisible, setPasswordVisible] = React.useState(false);

  // When you click the Create Account button, sendStuff runs.
  // Send formData to the server using fetch('/auth/signup').
  const sendStuff = async (event) => {
    event.preventDefault();

    try {
      const response = await fetch('/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json;charset=UTF-8'
        },
        body: JSON.stringify(formData),
      });

      // The server sends back { message: '...' }, even for validation errors.
      // 400 = bad input, 409 = username taken, 201 = created.
      const data = await response.json();

      setMessage(data.message);
      setSuccess(response.ok);

      // Clear the credentials after successful account creation.
      if (response.ok) {
        setFormData({ username: '', password: '' });

        // End the previous account's session.
        try {
          const logoutResponse = await fetch('/auth/logout', {
            method: 'POST'
          });

          if (!logoutResponse.ok) {
            setMessage('Account created. Please sign in to your new account');
          }
        } catch (error) {
          console.error(error);
          setMessage('Account created. Please sign in to your new account');
        }
      }

    } catch (error) {
      console.error('There was a problem with the fetch operation:', error);
      setMessage('Unable to create account');
    }
  };

  // De-structure the event object directly in the function parameters
  // (same as madlibs.js).
  const handleChange = ({ target: { name, value } }) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <form className="form-signin" method="post" onSubmit={sendStuff}>

      <h1>KeyRush</h1>

      {/* Red error message, like the #message div in Node5-Authentication */}
      {message && !success && <p id="message">{message}</p>}

      {success ? (
        <>
          <h2>Account Created!</h2>

          <p>{message}</p>

          <p>You're ready to start playing KeyRush.</p>

          <a className="btn btn-lg btn-primary" href="/login.html">
            Log In to Play
          </a>
        </>
      ) : (
        <>
          <h2>Create Account</h2>

          <p>Join KeyRush, track your best times and compete on the leaderboard.</p>

          {/* Account credentials are separate from the game sequences.
              Uppercase letters and special characters are now allowed.
              maxLength 50 matches the username column in database/schema.sql. */}

          <input
            className="form-control"
            type="text"
            name="username"
            placeholder="Username"
            maxLength="50"
            value={formData.username}
            onChange={handleChange}
            required
            autoFocus
          />

          <input
            className="form-control"
            type={passwordVisible ? 'text' : 'password'}
            name="password"
            id="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            required
          />

          {/* Toggle whether the password is visible. */}
          <div className="checkbox mb-3">
            <label>
              <input
                type="checkbox"
                checked={passwordVisible}
                onChange={e => setPasswordVisible(e.target.checked)}
              /> Show password
            </label>
          </div>

          <button
            className="btn btn-lg btn-primary w-100"
            type="submit"
          >
            Create Account
          </button>

          <div style={{
            marginTop: '15px',
            borderTop: '1px solid #888',
            paddingTop: '15px'
          }}>
            Already have an account?
            <a href="/login.html"> Log In</a>
          </div>
        </>
      )}
    </form>
  );
};

const signup = createRoot(document.getElementById('signup'));
signup.render(<SignupComponent />);