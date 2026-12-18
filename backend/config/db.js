// MediCore database adapter.
// Local mode uses embedded PostgreSQL (PGlite), so no internet/database account is needed.
// Cloud mode keeps the existing managed PostgreSQL connection.
require('dotenv').config();

if ((process.env.DATABASE_MODE || 'local').toLowerCase() === 'local') {
    const path = require('path');
    const { PGlite } = require('@electric-sql/pglite');
    const dataDir = path.resolve(__dirname, '..', '..', 'data', 'medicore');
    const database = new PGlite(dataDir);

    module.exports = {
        query: (sql, params = []) => database.query(sql, params),
        exec: (sql) => database.exec(sql),
        end: () => database.close()
    };
} else {
    const { Pool } = require('pg');
    const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('localhost')
            ? false
            : { rejectUnauthorized: false }
    });
    pool.on('error', (err) => console.error('Unexpected database error:', err));
    module.exports = pool;
}
