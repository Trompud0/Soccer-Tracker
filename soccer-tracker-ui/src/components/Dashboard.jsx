import React, { useEffect, useState } from 'react';

export default function Dashboard({ user, token }) {
  const [favoriteTeams, setFavoriteTeams] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');


  useEffect(() => {
    const fetchFavorites = async () => {
        const token = localStorage.getItem('token');
         if (!token) {
            setError('No token found');
            setLoading(false);
            return;
        }

        try {
            const response = await fetch('/api/favorites', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch favorites');
            }

            const data = await response.json();
            setFavoriteTeams(data);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    fetchFavorites();
  }, []);

  const handleSearch = async (query) => {
    setLoading(true);
    setError(null);

    try {
        const response = await fetch(`/api/teams/search?name=${encodeURIComponent(query)}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to search teams');
        }
        
        setSearchResults(data.teams || []);

    } catch (err) {
        setError(err.message);
    } finally {
        setLoading(false);
    }
  }

  const handleFollow = async (teamId) => {
    setLoading(true);
    setError(null);

    try {
        const response = await fetch(`/api/favorites`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ team_id: teamId, team_name: searchResults.find(team => team.id === teamId).name, team_logo_url: searchResults.find(team => team.id === teamId).logo })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to follow team');
        }

        setFavoriteTeams(prev => [...prev, data]);

    } catch (err) {
        setError(err.message);
    } finally {
        setLoading(false);
    }
  }

  const handleUnfollow = async (teamId) => {
    setLoading(true);
    setError(null);

    try {
        const response = await fetch(`/api/favorites/${teamId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to unfollow team');
        }

        setFavoriteTeams(prev => prev.filter(team => team.team_id !== teamId));

    } catch (err) {
        setError(err.message);
    } finally {
        setLoading(false);
    }
  }

  return (
    <div className="dashboard">
      <h1>Welcome to Your Soccer Tracker, {user?.username}!</h1>

      {/* 1. TEAM SEARCH FORM */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSearch(searchQuery);
        }}
      >
        <input
          type="text"
          placeholder="Search for a club (e.g., Arsenal)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          Search
        </button>
      </form>

      {loading && <p>Loading...</p>}
      {error && <p className="error">{error}</p>}

      {/* 2. FOLLOWED TEAMS (OR EMPTY STATE WELCOME) */}
      <section>
        <h2>Your Followed Teams</h2>
        {favoriteTeams.length === 0 ? (
          <p>
            You aren't following any teams yet! Search for your favorite club above to start tracking their season.
          </p>
        ) : (
          <ul>
            {favoriteTeams.map((fav) => (
              <li key={fav.team_id}>
                {fav.team_logo_url && (
                  <img src={fav.team_logo_url} alt={fav.team_name} width="24" />
                )}
                <span>{fav.team_name}</span>
                <button type="button" onClick={() => handleUnfollow(fav.team_id)}>
                  Unfollow
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. SEARCH RESULTS */}
      {searchResults.length > 0 && (
        <section>
          <h2>Search Results</h2>
          <ul>
            {searchResults.map((team) => (
              <li key={team.id}>
                {team.logo && <img src={team.logo} alt={team.name} width="24" />}
                <span>
                  {team.name} ({team.country})
                </span>
                <button type="button" onClick={() => handleFollow(team.id)}>
                  Follow
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}