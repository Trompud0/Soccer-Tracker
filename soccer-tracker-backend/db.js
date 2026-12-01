import pg from 'pg';
import dotenv from 'dotenv';

// Load variables from the .env file
dotenv.config();

const { Pool } = pg;

const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
});

// Test databse connection on startup
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('❌ Postbird Database Connection Error:', err.stack);
    } else {
        console.log('🐘 Postbird Database connected successfully!');
    }
});

export const query = (text, params) => pool.query(text, params);
export { pool };