import express from 'express';
import { query } from '../db.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET /api/matches/:fixtureId
router.get('/:fixtureId', verifyToken, async (req, res) => {
    const { fixtureId } = req.params;

    try {
        // Check if we have a cached version of this match and if it's still fresh
        const cacheResult = await query(
            'SELECT match_data, last_updated FROM match_cache WHERE fixture_id = $1',
            [fixtureId]
        );

        if (cacheResult.rows.length > 0) {
            const cachedMatch = cacheResult.rows[0];
            const ageInMs = Date.now() - new Date(cachedMatch.last_updated).getTime();
            const statusShort = cachedMatch.match_data?.fixture?.status?.short;
            
            const finishedStatuses = ['FT', 'AET', 'PEN'];
            const liveStatuses = ['1H', 'HT', '2H', 'ET', 'P'];

            let ttl = 2 * 60 * 60 * 1000; // Time-to-live for the cached match data

            if (finishedStatuses.includes(statusShort)) {
              ttl = Infinity; // Finished games never change, so cache forever!
            } else if (liveStatuses.includes(statusShort)) {
              ttl = 60 * 1000; // 1 minute during live action
            }

            // If the cached data is still fresh, return it immediately
            if (ageInMs < ttl) {
                return res.json({ source: 'cache', data: cachedMatch.match_data });
            }
            
        }

        const apiResponse = await fetch(
            `https://v3.football.api-sports.io/fixtures?id=${fixtureId}`,
            {
                headers: {
                    'x-apisports-key': process.env.API_FOOTBALL_KEY
                }
            }
        );

        const apiData = await apiResponse.json();
        const fixtureData = apiData.response?.[0];

        if (!fixtureData) {
            return res.status(404).json({ error: "Fixture not found in API-Football." });
        }

        const homeTeamId = fixtureData.teams.home.id;
        const awayTeamId = fixtureData.teams.away.id;

        await query(
            `INSERT INTO match_cache (fixture_id, team_home_id, team_away_id, match_data, last_updated)
             VALUES ($1, $2, $3, $4, NOW())
             ON CONFLICT (fixture_id)
             DO UPDATE SET match_data = EXCLUDED.match_data, last_updated = NOW()`,
            [fixtureId, homeTeamId, awayTeamId, JSON.stringify(fixtureData)]
        );

        res.json({ source: 'api', data: fixtureData });

    } catch (err) {
        console.error("Match Fetch Error:", err.message);
        console.error("Underlying Cause:", err.cause);
        res.status(500).json({ error: "Server error fetching match data." });
    }
});

export default router;
