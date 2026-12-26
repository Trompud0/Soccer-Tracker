import React, { useEffect, useState } from 'react';
import TeamFixtures from './TeamFixtures';
import MatchDetails from './MatchDetails';

export default function Dashboard({ user, searchError, favoriteTeams, setFavoriteTeams }) {
  const [feedMatches, setFeedMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSlowStart, setIsSlowStart] = useState(false);
  const [error, setError] = useState(null);
  const [filterTeamId, setFilterTeamId] = useState('ALL'); 

  const [selectedTeam, setSelectedTeam] = useState(() => {
    const saved = sessionStorage.getItem('selectedTeam');
    return saved ? JSON.parse(saved) : null;
  });

  const [selectedMatchId, setSelectedMatchId] = useState(() => {
    return sessionStorage.getItem('selectedMatchId') || null;
  });


  // Keep selectedTeam & selectedMatchId synced with sessionStorage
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

  // 1. Fetch followed teams on load
  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const response = await fetch(`/api/favorites`, {
          method: 'GET',
          credentials: 'include'
        });
        if (!response.ok) throw new Error('Failed to fetch favorites');
        const data = await response.json();
        setFavoriteTeams(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [setFavoriteTeams]);

  // 2. Fetch recent/upcoming matches for all followed teams for the main feed
  useEffect(() => {
    const fetchFeedMatches = async () => {
      if (favoriteTeams.length === 0) {
        setFeedMatches([]);
        return;
      }

      try {
          const responses = await Promise.all(
          favoriteTeams.map(async (fav) => {
            const res = await fetch(`/api/teams/${fav.team_id}/fixtures`, {
              credentials: 'include'
            });
            if (!res.ok) return [];
            const data = await res.json();
            // Handle whether your backend returns an array directly or { fixtures: [...] } / { data: [...] }
            return Array.isArray(data) ? data : data.fixtures || data.data || [];
          })
        );

        const allMatches = responses.flat().filter((m) => m?.fixture?.id);
        const uniqueMatches = Array.from(
          new Map(allMatches.map((m) => [m.fixture.id, m])).values()
        );
        uniqueMatches.sort((a, b) => new Date(b.fixture.date) - new Date(a.fixture.date));

        setFeedMatches(uniqueMatches.slice(0, 15));
      } catch (err) {
        console.error('Error building feed:', err);
      }
    };

    fetchFeedMatches();
  }, [favoriteTeams]);

  // 3. Handle slow start message for server booting up
  useEffect(() => {
    if (!loading) { 
      setIsSlowStart(false);
      return;
    }

    const timer = setTimeout(() => {
      setIsSlowStart(true);
    }, 5000);

    return () => clearTimeout(timer);

  }, [loading]);

  const handleUnfollow = async (teamId) => {
    setError(null);
    try {
      const response = await fetch(`/api/favorites/${teamId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to unfollow team');

      setFavoriteTeams((prev) => prev.filter((team) => team.team_id !== teamId));
      if (selectedTeam?.team_id === teamId) setSelectedTeam(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const displayMatches = filterTeamId === 'ALL' ? feedMatches : feedMatches.filter(m => m.teams.home.id === Number(filterTeamId) || m.teams.away.id === Number(filterTeamId));

  return (
    <div className="dashboard-grid">
      {/* LEFT COLUMN: Main Feed, Team Schedule, or Match Details */}
      <div className="main-feed">
        {(error || searchError) && <p className="error">{error || searchError}</p>}

        {selectedMatchId ? (
          <MatchDetails
            fixtureId={selectedMatchId}
            onBack={() => setSelectedMatchId(null)}
          />
        ) : selectedTeam ? (
          <TeamFixtures
            selectedTeam={selectedTeam}
            onBack={() => setSelectedTeam(null)}
            onSelectMatch={(id) => setSelectedMatchId(id)}
          />
        ) : (
          <section>
            <div className="view-header">
              <h2>Following (2024-2025)</h2>
              <select
                value={filterTeamId}
                onChange={(e) => setFilterTeamId(e.target.value)}
              >
                <option value="ALL">All Teams</option>
                {favoriteTeams.map((team) => (
                  <option key={team.team_id} value={team.team_id}>
                    {team.team_name}
                  </option>
                ))}
              </select>
            </div>
            {loading ? (
              <p>
                {isSlowStart ? 
                  'Waiting for server to boot up...'
                  : 'Loading matches...'
                }
              </p>
            ) : favoriteTeams.length === 0 ? (
              <p>
                Search for a club in the top bar and click <strong>+ Follow</strong> to see their matches here!
              </p>
            ) : feedMatches.length === 0 ? (
              <p>No recent or upcoming matches found for your followed teams.</p>
            ) : (
              <ul>
                {displayMatches.map((item) => (
                  <li key={item.fixture.id}>
                    <div>
                      <strong>{item.teams.home.name}</strong> {item.goals.home ?? '-'} vs{' '}
                      {item.goals.away ?? '-'} <strong>{item.teams.away.name}</strong>
                      <div className="dropdown-team-country">
                        {new Date(item.fixture.date).toLocaleDateString()} • {item.fixture.status.short}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-sm"
                      onClick={() => setSelectedMatchId(item.fixture.id)}
                    >
                      Match Details
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      {/* RIGHT COLUMN: Compact Following Sidebar */}
      <aside className="sidebar-card">
        <section>
          <h2>Following ({favoriteTeams.length})</h2>
          {favoriteTeams.length === 0 ? (
            <p className="dropdown-team-country">No teams followed yet.</p>
          ) : (
            <ul>
              {favoriteTeams.map((fav) => (
                <li key={fav.team_id} className="sidebar-team-row">
                  <div
                    className="team-info"
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setSelectedMatchId(null);
                      setSelectedTeam(fav);
                    }}
                  >
                    {fav.team_logo_url && <img src={fav.team_logo_url} alt={fav.team_name} />}
                    <span>{fav.team_name}</span>
                  </div>
                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    title="Unfollow"
                    onClick={() => handleUnfollow(fav.team_id)}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
