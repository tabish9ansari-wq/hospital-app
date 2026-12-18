// Initialize MediCore tables in the selected database.
const fs = require('fs');
const path = require('path');
const db = require('./db');

async function setup() {
    try {
        const schema = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');
        if (typeof db.exec === 'function') await db.exec(schema);
        else await db.query(schema);
        console.log('MediCore database tables are ready.');
    } catch (err) {
        console.error('Database setup failed:', err.message);
        process.exitCode = 1;
    } finally {
        await db.end();
    }
}
setup();
