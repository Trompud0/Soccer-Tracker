import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

export const verifyToken = (req, res, next) => {
    // 1. Look for the token in the request headers (Format: "Bearer <token>")
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    // If no token is provided, block them
    if (!token) {
        return res.status(401).json({ error: "Access denied. No token provided." });
    }

    try {
        // 3. Verify the token using the secret key
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 4. Attach the user's ID to the request so the next route knows who they are
        req.user = decoded; 
        
        next(); 
    } catch (err) {
        res.status(403).json({ error: "Invalid or expired token." });
    }
};
