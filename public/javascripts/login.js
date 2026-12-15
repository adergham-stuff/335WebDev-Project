import React from 'react';
import { createRoot } from 'react-dom/client';

// Check if the player clicked Play Again
const playAgainMode =
  new URLSearchParams(window.location.search).get('play') === 'true';

// Characters the player can click
const CHARACTERS = 'abcdefghijklmnopqrstuvwxyz0123456789'.split('');

// Shuffle the character board
function shuffle(array) {
  return array.slice().sort(() => Math.random() - 0.5);
}

// Individual character button
function CharButton({ value, onCharClick }) {
  return (
    <button className="char" onClick={onCharClick}>
      {value}
    </button>
  );
}

const LoginGameComponent = () => {
  const [started, setStarted] = React.useState(false);
  const [startTime, setStartTime] = React.useState(0);
  const [now, setNow] = React.useState(0);
  const [field, setField] = React.useState('username');
  const [formData, setFormData] = React.useState({ username: '', password: '' });
  const [chars, setChars] = React.useState(shuffle(CHARACTERS));
  const [message, setMessage] = React.useState('');
  const [authenticated, setAuthenticated] = React.useState(false);
  const [checkingSession, setCheckingSession] = React.useState(playAgainMode);

  // Actual account credentials
  const [credentials, setCredentials] = React.useState({
    username: '',
    password: '',
  });

  // Randomly generated game sequences
  const [target, setTarget] = React.useState({
    username: '',
    password: '',
  });

  // Only reuse the existing session when clicking Play Again
  React.useEffect(() => {
    if (!playAgainMode) {
      return;
    }

    fetch('/auth/session')
      .then(response => {
        setAuthenticated(response.ok);
      })
      .catch(error => console.error(error))
      .finally(() => setCheckingSession(false));
  }, []);

  // Update the displayed timer
  React.useEffect(() => {
    if (!started) {
      return;
    }

    const timer = setInterval(() => {
      setNow(Date.now());
    }, 100);

    return () => clearInterval(timer);
  }, [started]);

  // Authenticate the player
  const loginUser = async () => {
    try {
      const response = await fetch('/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(credentials)
      });

      if (!response.ok) {
        setMessage('Incorrect username or password');
        return;
      }

      setAuthenticated(true);
      setCredentials({
        username: '',
        password: ''
      });
      setMessage('');

    } catch (error) {
      console.error(error);
      setMessage('Unable to log in');
    }
  };

  // End the current session and return to the login page
  const logout = async () => {
    try {
      const response = await fetch('/auth/logout', {
        method: 'POST'
      });

      if (!response.ok) {
        setMessage('Unable to log out');
        return;
      }

      window.location.replace('/login.html');

    } catch (error) {
      console.error(error);
      setMessage('Unable to log out');
    }
  };

  // Request new sequences and start the game
  const startGame = () => {
    fetch('/game/start', { method: 'POST' })
      .then(response => response.json())
      .then(data => {
        if (data.message === 'Game started') {

          setTarget({
            username: data.username,
            password: data.password
          });

          setFormData({
            username: '',
            password: ''
          });

          setField('username');
          setChars(shuffle(CHARACTERS));
          setMessage('');

          const currentTime = Date.now();
          setStartTime(currentTime);
          setNow(currentTime);
          setStarted(true);

        } else {
          setMessage(data.message);
        }
      })
      .catch(error => {
        console.error('There was a problem with the fetch operation:', error);
        setMessage('Unable to start the game');
      });
  };

  // Add a character to the selected box and shuffle
  function handleCharClick(c) {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field] + c
    }));

    setChars(shuffle(CHARACTERS));
  }

  // Remove the last character from the selected box
  function handleBackspace() {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].slice(0, -1)
    }));
  }

  // Submit the completed sequences to the server
  const sendStuff = async () => {
    try {
      const response = await fetch('/game/complete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json;charset=UTF-8'
        },
        body: JSON.stringify(formData),
      });

      if (response.status === 401) {
        setStarted(false);
        setAuthenticated(false);
        setMessage('Please log in again');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      // Redirect to the profile with the completed game time
      window.location.href = '/profile.html?duration=' + data.duration;

    } catch (error) {
      console.error('There was a problem with the fetch operation:', error);
      setMessage('Unable to submit the game');
    }
  };

  // Wait until the session check finishes
  if (checkingSession) {
    return <p>Loading KeyRush...</p>;
  }

  // Normal login screen
  if (!authenticated) {
    return (
      <div>
        <h1>KeyRush</h1>
        <h2>Log In</h2>

        <p>Log in to play and track your personal records.</p>

        {message && <p id="message">{message}</p>}

        <div style={{ maxWidth: '330px', margin: 'auto' }}>
          <input
            className="form-control"
            type="text"
            placeholder="Username"
            value={credentials.username}
            onChange={e => setCredentials(prev => ({
              ...prev,
              username: e.target.value
            }))}
          />

          <input
            className="form-control"
            type="password"
            placeholder="Password"
            value={credentials.password}
            onChange={e => setCredentials(prev => ({
              ...prev,
              password: e.target.value
            }))}
          />

          <button
            className="btn btn-primary"
            onClick={loginUser}
          >
            Log In
          </button>

          <p>
            Don't have an account?
            <a href="/signup.html"> Create Account</a>
          </p>
        </div>
      </div>
    );
  }

  // Display the start screen before the game begins
  if (!started) {
    return (
      <div>
        <h1>KeyRush</h1>
        <h2>Ready to Play?</h2>

        {message && <p id="message">{message}</p>}

        <p>Find. Click. Compete.</p>

        <div style={{ margin: '25px auto', maxWidth: '450px' }}>
          <h3>How to Play</h3>

          <p>1. Find the characters in both target sequences.</p>
          <p>2. Click each character in the correct order.</p>
          <p>3. The board shuffles after every click.</p>
          <p>4. Complete both sequences and submit your time.</p>
        </div>

        <button
          className="btn btn-lg btn-primary"
          onClick={startGame}
        >
          Start Game
        </button>

        <div style={{ marginTop: '20px' }}>
          <a
            className="btn btn-secondary"
            href="/profile.html"
          >
            Stats & Rankings
          </a>{' '}

          <button
            className="btn btn-outline-danger"
            onClick={logout}
          >
            Log Out
          </button>
        </div>
      </div>
    );
  }

  // Create the character buttons
  const charButtons = chars.map((c) => (
    <CharButton
      key={c}
      value={c}
      onCharClick={() => handleCharClick(c)}
    />
  ));

  // Main game screen
  return (
    <div>
      <h1>KeyRush</h1>

      <div className="timer">
        Time: {((now - startTime) / 1000).toFixed(1)}s
      </div>

      {message && <p id="message">{message}</p>}

      {/* Display the sequences the player needs to enter */}
      <div>
        <h3>Target Sequences</h3>

        <p>Sequence 1: <strong>{target.username}</strong></p>
        <p>Sequence 2: <strong>{target.password}</strong></p>
      </div>

      {/* Read-only inputs controlled by the character buttons */}
      <div style={{ maxWidth: '330px', margin: 'auto' }}>
        <input
          className={field === 'username' ? 'form-control active-field' : 'form-control'}
          type="text"
          placeholder="Sequence 1"
          readOnly
          value={formData.username}
          onClick={() => setField('username')}
        />

        <input
          className={field === 'password' ? 'form-control active-field' : 'form-control'}
          type="text"
          id="password"
          placeholder="Sequence 2"
          readOnly
          value={formData.password}
          onClick={() => setField('password')}
        />
      </div>

      <p>
        Active sequence: <strong>{field === 'username' ? '1' : '2'}</strong>
      </p>

      <div className="char-board">
        {charButtons}
      </div>

      <button
        className="btn btn-secondary"
        onClick={handleBackspace}
      >
        Backspace
      </button>{' '}

      <button
        className="btn btn-secondary"
        onClick={() => setField(field === 'username' ? 'password' : 'username')}
      >
        Switch Sequence
      </button>{' '}

      <button
        className="btn btn-success"
        onClick={sendStuff}
      >
        Finish Game
      </button>
    </div>
  );
};

const login = createRoot(document.getElementById('login'));
login.render(<LoginGameComponent />);