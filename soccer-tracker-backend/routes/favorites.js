import express from 'express';
import { query } from '../db.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get all followed teams for the logged-in user
router.get('/', verifyToken, async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await query('SELECT * FROM followed_teams WHERE user_id = $1', [userId]);
        res.json(result.rows);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Server error fetching favorites." });
    }
});

// Follow a new team for the logged-in user
router.post('/', verifyToken, async (req, res) => {
    const { team_id, team_name, team_logo_url } = req.body;
    const userId = req.user.userId;

    try {
      if (!team_id || !team_name) {
        return res.status(400).json({ error: "Missing required fields." });
      }

      const newFavorite = await query(
        'INSERT INTO followed_teams (user_id, team_id, team_name, team_logo_url) VALUES ($1, $2, $3, $4) RETURNING *',
        [userId, team_id, team_name, team_logo_url]
      );
      
      res.status(201).json(newFavorite.rows[0]);

    } catch (err) {
        // Code '23505' catches duplicate favorites because of unique constraint
        if (err.code === '23505') {
            return res.status(400).json({ error: "You are already following this team." });
        }
        console.error(err.message);
        res.status(500).json({ error: "Server error adding favorite." });
    }
});

// Unfollow a team for the logged-in user
router.delete('/:team_id', verifyToken, async (req, res) => {
    const { team_id } = req.params;
    const userId = req.user.userId;

    try {
        const result = await query('DELETE FROM followed_teams WHERE user_id = $1 AND team_id = $2 RETURNING *', [userId, team_id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Favorite not found." });
        }

        res.json({ message: "Team unfollowed successfully." });

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Server error removing favorite." });
    }
});

export default router;
