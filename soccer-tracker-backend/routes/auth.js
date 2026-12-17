import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';

const router = express.Router();

const isProduction = process.env.NODE_ENV === 'production';

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'None' : 'Lax',
    maxAge: 3 * 60 * 60 * 1000 // 3 hours in milliseconds
};

//Registration route
router.post('/register', async (req, res) => {
    const { username, email, password } = req.body;

    try {
        // Basic check to ensure all fields were sent
        if (!username || !email || !password) {
            return res.status(400).json({ error: "Please provide username, email, and password." });
        }

        // Check if user already exists in Postbird
        const userExists = await query(
            'SELECT * FROM users WHERE email = $1 OR username = $2',
            [email, username]
        );

        if (userExists.rows.length > 0) {
            return res.status(400).json({ error: "Username or email is already taken." });
        }

        // Scramble (hash) the password 10 rounds deep
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Insert the new user into Postbird and return their safe details
        const newUser = await query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, created_at',
            [username, email, passwordHash]
        );

        const createdUser = newUser.rows[0];

        // Generate a secure JWT badge valid for 24 hours
        const token = jwt.sign(
            { userId: createdUser.id, username: createdUser.username },
            process.env.JWT_SECRET,
            { expiresIn: '3h' }
        );

        res.cookie('token', token, cookieOptions);

        res.status(201).json({
            message: "User registered successfully!",
            user: createdUser,
        });

    } catch (err) {
        console.error("Registration Error:", err.message);
        res.status(500).json({ error: "Server error during registration." });
    }
});

//Login route
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // Find the user by email
        const userResult = await query('SELECT * FROM users WHERE email = $1', [email]);

        if (userResult.rows.length === 0) {
            return res.status(401).json({ error: "Invalid email or password." });
        }

        const user = userResult.rows[0];

        // Compare the typed password against the scrambled hash in database
        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) {
            return res.status(401).json({ error: "Invalid email or password." });
        }

        // Generate a secure JWT badge valid for 24 hours
        const token = jwt.sign(
            { userId: user.id, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '3h' }
        );
        
        res.cookie('token', token, cookieOptions);

        res.json({
            message: "Logged in successfully!",
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });

    } catch (err) {
        console.error("Login Error:", err.message);
        res.status(500).json({ error: "Server error during login." });
    }
});

// Logout route 
router.post('/logout', (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax'
    });
    res.json({ message: "Logged out successfully!" });
});

// A one click demo account
router.post('/demo', async (req, res) => {
    const demoEmail = 'demo@pitchpulse.com';
    const demoUsername = 'demoscout';

    try {
      let userResult = await query('SELECT * FROM users WHERE email = $1', [demoEmail]); 
      let demoUser;
      
      if (userResult.rows.length === 0) {
        const randomHash = await bcrypt.hash('demo_account_secret_key', 10);
        const createdUser = await query(
          'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email',
          [demoUsername, demoEmail, randomHash]
        );
        demoUser = createdUser.rows[0];

        await query(
            `INSERT INTO followed_teams (user_id, team_id, team_name, team_logo_url)
            VALUES ($1, 42, 'Arsenal', 'https://media.api-sports.io/football/teams/42.png'),
                    ($1, 529, 'Barcelona', 'https://media.api-sports.io/football/teams/529.png')
            ON CONFLICT DO NOTHING`,
            [demoUser.id]
        );
      } else {
        demoUser = userResult.rows[0];
      }

        const token = jwt.sign(
            { userId: demoUser.id, username: demoUser.username },
            process.env.JWT_SECRET,
            { expiresIn: '3h' }
        );

        res.cookie('token', token, cookieOptions);

        res.json({
            message: "Demo login successful!",
            user: {
                id: demoUser.id,
                username: demoUser.username,
                email: demoUser.email
            }
        });
    } catch (err) {
        console.error("Demo Login Error:", err.message);
        res.status(500).json({ error: "Server error during demo login." });
    }
});

export default router;
