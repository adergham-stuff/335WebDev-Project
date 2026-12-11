import React from 'react';
import { createRoot } from 'react-dom/client';

// The login game puts the time in the URL: /profile.html?duration=4321
// Reading it is the same as Node5-Authentication/public/profile.html
const urlParams = new URLSearchParams(window.location.search);
const duration = urlParams.get('duration');

// Convert milliseconds to seconds.
function toSeconds(ms) {
  return (ms / 1000).toFixed(2) + 's';
}

// Asking the server who is logged in is based on exam/public/javascripts/whoami.js
// The page itself replaces Node5-Authentication/public/profile.html
const ProfileComponent = () => {
  const [data, setData] = React.useState('');
  const [stats, setStats] = React.useState('');
  const [leaderboard, setLeaderboard] = React.useState([]);
  const [loggedIn, setLoggedIn] = React.useState(true);
  const [message, setMessage] = React.useState('');
  const [loggingOut, setLoggingOut] = React.useState(false);
  const [leaderboardError, setLeaderboardError] = React.useState('');
  const [leaderboardLoading, setLeaderboardLoading] = React.useState(true);

  // Check if the player has an authenticated session.
  React.useEffect(() => {
    fetch('/auth/session')
      .then(response => {
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        return response.json();
      })
      .then(data => {
        setData(data);
      })
      .catch(error => {
        setLoggedIn(false);
        console.error(error);
      });
  }, []);

  // Get the player's stats from the database.
  // Same fetch pattern as Node4-Postgres/public/javascripts/car.js
  React.useEffect(() => {
    fetch('/game/stats')
      .then(response => {
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        return response.json();
      })
      .then(data => {
        setStats(data.stats);
      })
      .catch(error => {
        console.error(error);
        setMessage('Unable to retrieve player statistics.');
      });
  }, []);

  // Retrieve the top 10 players and their fastest game times.
  React.useEffect(() => {
    fetch('/game/leaderboard')
      .then(response => {
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        return response.json();
      })
      .then(data => {
        setLeaderboard(data.leaderboard);
      })
      .catch(error => {
        setLeaderboardError('Unable to retrieve leaderboard.');
        console.error(error);
      })
      .finally(() => {
        setLeaderboardLoading(false);
      });
  }, []);

  // End the player's session and return to the login page.
  const logout = async () => {
    setLoggingOut(true);
    setMessage('');

    try {
      const response = await fetch('/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      });

      if (!response.ok) {
        throw new Error(`Logout failed (${response.status})`);
      }

      window.location.replace('/login.html');

    } catch (error) {
      setMessage(error.message);
      setLoggingOut(false);
      console.error(error);
    }
  };

  // Play Again keeps the current account logged in.
  const playAgain = () => {
    window.location.href = '/login.html?play=true';
  };

  // Check whether the current player is already on the leaderboard.
  const onLeaderboard = data && leaderboard.some(
    player => player.username === data.user.username
  );

  // If the player is not logged in, display a login link.
  if (!loggedIn) {
    return (
      <div className="text-center">
        <h2>You are not logged in.</h2>

        <a className="btn btn-primary" href="/login.html">
          Log In
        </a>
      </div>
    );
  }

  // Wait until the player's account information is loaded.
  if (!data) {
    return <p>Loading...</p>;
  }

  return (
    <div className="text-center">

      {message && <p id="message">{message}</p>}

      <h1>Welcome, {data.user.username}!</h1>

      {duration && (
        <h2>
          You completed the game in{' '}
          <strong>
            {(duration / 1000).toFixed(2)} seconds
          </strong>
        </h2>
      )}

      {/* Navigation buttons above both tables. */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        margin: '20px 0'
      }}>

        <button
          className="btn btn-lg btn-primary"
          onClick={playAgain}
          disabled={loggingOut}
        >
          Play Again
        </button>

        <button
          className="btn btn-lg btn-danger"
          onClick={logout}
          disabled={loggingOut}
          style={{
            backgroundColor: '#dc3545',
            color: 'white'
          }}
        >
          {loggingOut ? 'Logging out...' : 'Log Out'}
        </button>

      </div>

      {/* Bootstrap row separates the stats and leaderboard.
          On smaller screens the columns stack vertically. */}
      <div className="row" style={{ marginTop: '30px' }}>

        {/* Left side: Personal statistics */}
        <div className="col-md-5">

          <h2>Your Stats</h2>

          {/* Stats table based on Node4-Postgres car.js */}
          {stats && Number(stats.total_games) > 0 && (
            <table className="table table-bordered">
              <tbody>

                <tr>
                  <td>Global rank</td>
                  <td><strong>#{stats.user_rank}</strong></td>
                </tr>

                <tr>
                  <td>Games played</td>
                  <td>{stats.total_games}</td>
                </tr>

                <tr>
                  <td>Latest time</td>
                  <td>{toSeconds(stats.latest_game)}</td>
                </tr>

                <tr>
                  <td>Fastest time</td>
                  <td>{toSeconds(stats.fastest_game)}</td>
                </tr>

                <tr>
                  <td>Slowest time</td>
                  <td>{toSeconds(stats.slowest_game)}</td>
                </tr>

                <tr>
                  <td>Average time</td>
                  <td>{toSeconds(stats.average_game)}</td>
                </tr>

              </tbody>
            </table>
          )}

          {/* Players without completed games do not have a rank. */}
          {stats && Number(stats.total_games) === 0 && (
            <div>
              <h3>Not ranked yet</h3>
              <p>Complete your first game to receive a rank.</p>
            </div>
          )}

        </div>

        {/* Right side: Global leaderboard */}
        <div className="col-md-7">

          <h2>Top 10 Leaderboard</h2>

          <div className="table-responsive">
            <table className="table table-bordered">

              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Username</th>
                  <th>Best Time</th>
                </tr>
              </thead>

              <tbody>

                {/* Highlight the currently logged-in player. */}
                {leaderboard.map(player => {
                  const isCurrentPlayer =
                    player.username === data.user.username;

                  const highlight = isCurrentPlayer
                    ? {
                        background: '#dce9ff',
                        fontWeight: 'bold'
                      }
                    : {};

                  return (
                    <tr key={player.username}>

                      <td style={highlight}>
                        #{player.rank}
                      </td>

                      <td style={highlight}>
                        {player.username}
                        {isCurrentPlayer ? ' (You)' : ''}
                      </td>

                      <td style={highlight}>
                        {toSeconds(player.best_time)}
                      </td>

                    </tr>
                  );
                })}

                {leaderboardLoading && (
                  <tr>
                    <td colSpan="3">Loading leaderboard...</td>
                  </tr>
                )}

                {leaderboardError && (
                  <tr>
                    <td colSpan="3">{leaderboardError}</td>
                  </tr>
                )}

                {!leaderboardLoading &&
                  !leaderboardError &&
                  leaderboard.length === 0 && (
                    <tr>
                      <td colSpan="3">No scores available.</td>
                    </tr>
                )}

                {/* Display the player's actual rank if they are
                    outside the top 10. */}
                {!leaderboardLoading &&
                  !leaderboardError &&
                  stats &&
                  Number(stats.total_games) > 0 &&
                  !onLeaderboard && (
                    <>
                      <tr>
                        <td colSpan="3">...</td>
                      </tr>

                      <tr>
                        <td style={{
                          background: '#dce9ff',
                          fontWeight: 'bold'
                        }}>
                          #{stats.user_rank}
                        </td>

                        <td style={{
                          background: '#dce9ff',
                          fontWeight: 'bold'
                        }}>
                          {data.user.username} (You)
                        </td>

                        <td style={{
                          background: '#dce9ff',
                          fontWeight: 'bold'
                        }}>
                          {toSeconds(stats.fastest_game)}
                        </td>
                      </tr>
                    </>
                )}

              </tbody>
            </table>
          </div>

          <p className="text-muted">
            Rankings are based on each player's fastest game.
          </p>

        </div>
      </div>
    </div>
  );
};

const profile = createRoot(document.getElementById('profile'));
profile.render(<ProfileComponent />);