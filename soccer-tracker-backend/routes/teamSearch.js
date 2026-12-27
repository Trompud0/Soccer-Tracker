import express, { raw } from 'express';
import { query } from '../db.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// ==========================================
// 1. SEARCH TEAMS BY NAME (GET /api/teams/search?name=arsenal)
// ==========================================
router.get('/search', verifyToken, async (req, res) => {
    const { name } = req.query;

    if (!name || name.length < 3) {
        return res.status(400).json({ error: "Search term must be at least 3 characters." });
    }

    try {
        const apiResponse = await fetch(
            `https://v3.football.api-sports.io/teams?search=${encodeURIComponent(name)}`,
            {
                headers: {
                    'x-apisports-key': process.env.API_FOOTBALL_KEY
                }
            }
        );

        const apiData = await apiResponse.json();

        if (apiData.errors && Object.keys(apiData.errors).length > 0) {
            console.error('API-Football error:', apiData.errors);
            return res.status(502).json({ error: Object.values(apiData.errors)[0] });
        }

        // Extract the raw team data from the API response
        const rawTeams = apiData.response || [];

        // Map the raw team data to a cleaner structure containing only the necessary fields
        const teams = rawTeams.map(item => ({
            id: item.team.id,
            name: item.team.name,
            country: item.team.country,
            logo: item.team.logo
        }));

        return res.json({ count: teams.length, teams });

    } catch (err) {
        console.error("Team Search Error:", err.message);
        res.status(500).json({ error: "Server error searching teams." });
    }
});

// ==========================================
// 2. GET TEAM SEASON FIXTURES (GET /api/teams/:teamId/fixtures?season=2024)
// ==========================================
router.get('/:teamId/fixtures', verifyToken, async (req, res) => {
    const { teamId } = req.params;
    const season = req.query.season || 2024;

    try {
        const apiResponse = await fetch(
            `https://v3.football.api-sports.io/fixtures?team=${teamId}&season=${season}`,
            {
                headers: {
                    'x-apisports-key': process.env.API_FOOTBALL_KEY
                }
            }
        );

        const apiData = await apiResponse.json();
        if (apiData.errors && Object.keys(apiData.errors).length > 0) {
            console.error('API-Football error:', apiData.errors);
            return res.status(502).json({ error: Object.values(apiData.errors)[0] });
        }
        const fixtures = apiData.response || [];

        return res.json({ count: fixtures.length, fixtures });

    } catch (err) {
        console.error("Team Fixtures Error:", err.message);
        res.status(500).json({ error: "Server error fetching team fixtures." });
    }
});

export default router;
