import {useState, useEffect} from 'react';

const TeamFixtures = ({ selectedTeam, onBack, onSelectMatch }) => { 
  const [fixtures, setFixtures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

  useEffect(() => {
    if (!selectedTeam) return;

    const fetchFixtures = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`${API_BASE_URL}/api/teams/${selectedTeam.team_id}/fixtures`, {
          method: 'GET',
          credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to fetch fixtures');
        }

        setFixtures(data.fixtures || []);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFixtures();
  }, [selectedTeam]);

  if (!selectedTeam) {
    return <p>Please select a team to view their fixtures.</p>;
  }

  return (
    <div className="team-fixtures">
      <h2>Fixtures for {selectedTeam.team_name}</h2>
      <div className="view-header">
        <button type="button" onClick={onBack}>← Back to Followed Teams</button>
      </div>
      {loading && <p>Loading...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && (
        <ul>
          {fixtures.map((item) => (
            <li key={item.fixture.id}>
              <strong>
                {item.teams.home.name} ({item.goals.home ?? '-'}) vs ({item.goals.away ?? '-'}) {item.teams.away.name}
              </strong>{' '}
              — {new Date(item.fixture.date).toLocaleDateString()} ({item.fixture.status.short})
              <button type="button" onClick={() => onSelectMatch(item.fixture.id)}>
                Match Details
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TeamFixtures;