const { Pool } = require('pg');
require('dotenv').config();

// PostgreSQL connection pool - reuses connections, better performance
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('localhost')
        ? false
        : { rejectUnauthorized: false } // Supabase/Neon jaise hosted DBs ke liye zaroori
});

pool.on('error', (err) => {
    console.error('Unexpected database error:', err);
});

module.exports = pool;
