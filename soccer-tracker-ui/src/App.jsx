import { useState } from 'react';
import './App.css';
import AuthForm from './components/AuthForm';
import Dashboard from './components/Dashboard';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem('token'));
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
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUser(null);
    setSearchResults([]);
    setSearchQuery('');
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    sessionStorage.clear();
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    setSearchError(null);

    try {
      const response = await fetch(`/api/teams/search?name=${encodeURIComponent(searchQuery)}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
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
              <input
                type="text"
                placeholder="Search clubs (e.g., Arsenal)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" disabled={searchLoading}>
                {searchLoading ? '...' : 'Search'}
              </button>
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
