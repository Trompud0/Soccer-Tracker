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

  // Lifted search state so the Navbar can run searches from anywhere
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);

  const handleAuthSuccess = (userData, token) => {
    setIsAuthenticated(true);
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = async () => {
    setIsAuthenticated(false);
    setUser(null);
    setSearchResults([]);
    setSearchQuery('');
    localStorage.removeItem('user');
    sessionStorage.clear(); // Clear session storage to remove selected team/match
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    setSearchError(null);

    try {
      const response = await fetch(`/api/teams/search?name=${encodeURIComponent(searchQuery)}`, {
        credentials: 'include',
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
            <form className="nav-search" onSubmit={handleSearch}>
              <div className="search-input-wrapper">
                <svg
                className="search-icon"
                xmlns="http://w3.org"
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
              placeholder={searchLoading ? 'Searching...' : 'Search PitchPulse'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={searchLoading}
              />
              </div>
            </form>
          </div>

          <div className="nav-user">
            <span>Hi, <strong>{user?.username}</strong></span>
            <button type="button" className="btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Centered Content Area */}
      <main className="main-content">
        <Dashboard
          user={user}
          token={localStorage.getItem('token')}
          searchResults={searchResults}
          setSearchResults={setSearchResults}
          searchError={searchError}
        />
      </main>
    </div>
  );
}

export default App;
