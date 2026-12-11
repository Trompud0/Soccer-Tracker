import {useState, useEffect} from 'react';

const MatchDetails = ({ fixtureId, onBack }) => { 
    const [matchInfo, setMatchInfo] = useState(null);

    const fetchMatchDetails = async () => {
            try {
                const response = await fetch(`/api/matches/${fixtureId}`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                });

                if (!response.ok) {
                    const data = await response.json();
                    throw new Error(data.error || 'Failed to fetch match details');
                }

                const data = await response.json();
                setMatchInfo({data: data.data, source: data.source});

            } catch (error) {
                console.error('Error fetching match details:', error);
            }
        };

    useEffect(() => {
      fetchMatchDetails();
    }, [fixtureId]);

    return (
        <div className="match-details">
            <h2>Match Details</h2>
            <div className="view-header">
              <button type="button" onClick={onBack}>← Back to Fixtures</button>
            </div>
            <button type="button" onClick={fetchMatchDetails}>Refresh</button>
            {matchInfo ? (
                <div className="scoreboard">
                  <div className="scoreboard-team">{matchInfo.data.teams.home.name}</div>
                    <div className="scoreboard-center">
                      <div className="scoreboard-score">
                        {matchInfo.data.goals.home ?? '-'} : {matchInfo.data.goals.away ?? '-'}
                      </div>
                      <div>{matchInfo.data.fixture.status.long}</div>
                      <span className={`badge ${matchInfo.source === 'cache' ? 'badge-cache' : 'badge-api'}`}>
                      {matchInfo.source === 'cache' ? '⚡ Database Cache' : '🌐 Live API'}
                      </span>
                    </div>
                  <div className="scoreboard-team">{matchInfo.data.teams.away.name}</div>
                </div>
            ) : (
                <p>Match details not available.</p>
            )}
        </div>
    );
}

export default MatchDetails;