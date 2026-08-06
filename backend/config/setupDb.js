// Ye script schema.sql file ko database mein run kar deti hai
// Chalao: npm run setup-db

const fs = require('fs');
const path = require('path');
const pool = require('./db');

async function setup() {
    try {
        const schemaPath = path.join(__dirname, '..', 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');
        await pool.query(schema);
        console.log('✅ Database tables successfully created!');
    } catch (err) {
        console.error('❌ Error setting up database:', err.message);
    } finally {
        await pool.end();
    }
}

setup();
