import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';

const router = express.Router();

//Registration route
//Update this route so that a new user also receives a JWT token upon successful registration, similar to the login route. This will allow the user to be automatically logged in after registering.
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
            { expiresIn: '24h' }
        );

        res.status(201).json({
            message: "User registered successfully!",
            user: createdUser,
            token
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
            { expiresIn: '24h' }
        );

        res.json({
            message: "Logged in successfully!",
            token,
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

export default router;
