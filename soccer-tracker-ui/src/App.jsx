import { useState } from 'react';
import './App.css';
import AuthForm from './components/AuthForm';
import Dashboard from './components/Dashboard';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem('user'));
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Lifted state so Navbar search & Dashboard sidebar share followed teams
  const [favoriteTeams, setFavoriteTeams] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const handleAuthSuccess = (userData) => {
    setIsAuthenticated(true);
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = async () => {
    setIsAuthenticated(false);
    setUser(null);
    setFavoriteTeams([]);
    setSearchResults([]);
    setSearchQuery('');
    localStorage.removeItem('user');
    sessionStorage.clear();
    await fetch(`/api/auth/logout`, { method: 'POST', credentials: 'include' });
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    setSearchError(null);

    try {
      const response = await fetch(`/api/teams/search?name=${encodeURIComponent(searchQuery)}`, {
        credentials: 'include'
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to search teams');
      setSearchResults(data.teams || []);
    } catch (err) {
      setSearchError(err.message);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleFollowFromNav = async (team) => {
    setSearchError(null);
    try {
      const response = await fetch(`/api/favorites`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          team_id: team.id,
          team_name: team.name,
          team_logo_url: team.logo
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to follow team');

      setFavoriteTeams((prev) => [...prev, data]);
    } catch (err) {
      setSearchError(err.message);
    }
  };

  if (!isAuthenticated) {
    return <AuthForm onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="app-shell">
      {/* Full-Width Top Navbar */}
      <header className="navbar">
        <div className="navbar-inner">
          <div className="nav-left">
            <span className="nav-brand">⚽ PitchPulse</span>

            <button
              type="button"
              className="mobile-search-toggle"
              aria-label="Toggle search"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            <div className={`search-container ${mobileSearchOpen ? 'is-open' : ''}`}>
              <form className="nav-search" onSubmit={handleSearch}>
                <div className="search-input-wrapper">
                  <svg
                    className="search-icon"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    type="text"
                    placeholder={searchLoading ? 'Searching...' : 'Search clubs...'}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    disabled={searchLoading}
                  />
                  {searchResults.length > 0 && (
                    <button
                      type="button"
                      className="search-clear-btn"
                      onClick={() => {
                        setSearchResults([]);
                        setSearchQuery('');
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </form>

              {/* Floating Search Results Dropdown */}
              {searchResults.length > 0 && (
                <div className="search-dropdown">
                  {searchResults.map((team) => {
                    const isAlreadyFollowing = favoriteTeams.some(
                      (fav) => fav.team_id === team.id
                    );
                    return (
                      <div key={team.id} className="search-dropdown-item">
                        <div className="team-info">
                          {team.logo && <img src={team.logo} alt={team.name} />}
                          <div>
                            <div className="dropdown-team-name">{team.name}</div>
                            <div className="dropdown-team-country">{team.country}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`btn-sm ${isAlreadyFollowing ? 'btn-secondary' : ''}`}
                          disabled={isAlreadyFollowing}
                          onClick={() => handleFollowFromNav(team)}
                        >
                          {isAlreadyFollowing ? '✓ Following' : '+ Follow'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="nav-user">
            <div className="nav-greeting">
              <span>
                Hi, <strong>{user?.username}</strong>
              </span>
            </div>
            <button type="button" className="btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Centered 2-Column Content Area */}
      <main className="main-content">
        <Dashboard
          user={user}
          searchError={searchError}
          favoriteTeams={favoriteTeams}
          setFavoriteTeams={setFavoriteTeams}
        />
      </main>
    </div>
  );
}

export default App;
