import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { query } from './db.js';
import authRoutes from './routes/auth.js';
import favoritesRoutes from './routes/favorites.js';
import matchesRoutes from './routes/matches.js';
import teamSearchRoutes from './routes/teamSearch.js';


dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json()); 

// A simple test route to make sure everything works
app.get('/api/health', (req, res) => {
    res.json({ status: "Server is UP and running smoothly!" });
});

app.use('/api/auth', authRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/matches', matchesRoutes);
app.use('/api/teams', teamSearchRoutes);


if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`⚽ Server running on http://localhost:${PORT}`);
  });
}

export default app;
