import React, { useEffect, useState } from 'react';
import TeamFixtures from './TeamFixtures';
import MatchDetails from './MatchDetails';

export default function Dashboard({ user, token, searchResults, setSearchResults, searchError }) {
  const [favoriteTeams, setFavoriteTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedTeam, setSelectedTeam] = useState(() => {
    const saved = sessionStorage.getItem('selectedTeam');
    return saved ? JSON.parse(saved) : null;
  });

  const [selectedMatchId, setSelectedMatchId] = useState(() => {
    return sessionStorage.getItem('selectedMatchId') || null;
  });

  // Save selectedTeam & selectedMatchId to sessionStorage so refresh keeps your place
  useEffect(() => {
    if (selectedTeam) {
      sessionStorage.setItem('selectedTeam', JSON.stringify(selectedTeam));
    } else {
      sessionStorage.removeItem('selectedTeam');
    }
  }, [selectedTeam]);

  useEffect(() => {
    if (selectedMatchId) {
      sessionStorage.setItem('selectedMatchId', selectedMatchId);
    } else {
      sessionStorage.removeItem('selectedMatchId');
    }
  }, [selectedMatchId]);

  // If user searches from the navbar while inside a team/match view, return to show results
  useEffect(() => {
    if (searchResults.length > 0) {
      setSelectedMatchId(null);
      setSelectedTeam(null);
    }
  }, [searchResults]);

  useEffect(() => {
    const fetchFavorites = async () => {
      const authToken = token || localStorage.getItem('token');
      if (!authToken) {
        setError('No token found');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch('/api/favorites', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${authToken}`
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
  }, [token]);

  const handleFollow = async (teamId) => {
    setLoading(true);
    setError(null);

    try {
      const teamObj = searchResults.find((team) => team.id === teamId);
      const response = await fetch('/api/favorites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          team_id: teamId,
          team_name: teamObj.name,
          team_logo_url: teamObj.logo
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to follow team');
      }

      setFavoriteTeams((prev) => [...prev, data]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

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

      setFavoriteTeams((prev) => prev.filter((team) => team.team_id !== teamId));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (selectedMatchId) {
    return (
      <MatchDetails
        fixtureId={selectedMatchId}
        onBack={() => setSelectedMatchId(null)}
      />
    );
  }

  if (selectedTeam) {
    return (
      <TeamFixtures
        selectedTeam={selectedTeam}
        onBack={() => setSelectedTeam(null)}
        onSelectMatch={(id) => setSelectedMatchId(id)}
      />
    );
  }

  return (
    <div className="dashboard">
      {loading && <p>Loading...</p>}
      {(error || searchError) && <p className="error">{error || searchError}</p>}

      {/* SEARCH RESULTS (Shows at top when active) */}
      {searchResults.length > 0 && (
        <section>
          <div className="view-header">
            <h2>Search Results</h2>
            <button type="button" className="btn-secondary" onClick={() => setSearchResults([])}>
              Clear Results
            </button>
          </div>
          <ul>
            {searchResults.map((team) => (
              <li key={team.id}>
                <div className="team-info">
                  {team.logo && <img src={team.logo} alt={team.name} />}
                  <span>
                    {team.name} ({team.country})
                  </span>
                </div>
                <button type="button" onClick={() => handleFollow(team.id)}>
                  Follow
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* FOLLOWED TEAMS */}
      <section>
        <h2>Your Followed Teams</h2>
        {favoriteTeams.length === 0 ? (
          <p>
            You aren't following any teams yet! Search for your favorite club in the bar above to start tracking their season.
          </p>
        ) : (
          <ul>
            {favoriteTeams.map((fav) => (
              <li key={fav.team_id}>
                <div className="team-info">
                  {fav.team_logo_url && <img src={fav.team_logo_url} alt={fav.team_name} />}
                  <span>{fav.team_name}</span>
                </div>
                <div className="btn-group">
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => handleUnfollow(fav.team_id)}
                  >
                    Unfollow
                  </button>
                  <button type="button" onClick={() => setSelectedTeam(fav)}>
                    View Fixtures
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
