const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, '..', 'scorra.db');
const schemaPath = path.join(__dirname, '..', 'database', 'schema.sqlite.sql');

async function initialize() {
    console.log('Initializing SQLite database at:', dbPath);
    
    // Check if db exists
    if (fs.existsSync(dbPath)) {
        console.log('Database already exists. Skipping initialization.');
        return;
    }

    const db = new sqlite3.Database(dbPath);
    const schema = fs.readFileSync(schemaPath, 'utf8');

    return new Promise((resolve, reject) => {
        db.exec(schema, (err) => {
            if (err) {
                console.error('Error initializing database:', err);
                reject(err);
            } else {
                console.log('Database initialized successfully.');
                db.close();
                resolve();
            }
        });
    });
}

if (require.main === module) {
    initialize();
}

module.exports = initialize;
