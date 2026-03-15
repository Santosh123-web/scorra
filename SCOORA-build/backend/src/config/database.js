const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, '..', '..', 'scorra.db');
const db = new sqlite3.Database(dbPath);

// Promisify query for compatibility with existing code
const query = (text, params = []) => {
    const sqliteSql = text.replace(/\$(\d+)/g, '?');
    const command = sqliteSql.trim().toUpperCase();
    
    return new Promise((resolve, reject) => {
        // Use db.all if it's a SELECT or has a RETURNING clause
        if (command.startsWith('SELECT') || sqliteSql.includes('RETURNING')) {
            db.all(sqliteSql, params, (err, rows) => {
                if (err) return reject(err);
                resolve({ rows, rowCount: rows.length });
            });
        } else {
            db.run(sqliteSql, params, function(err) {
                if (err) return reject(err);
                resolve({ rows: [], rowCount: this.changes, lastID: this.lastID });
            });
        }
    });
};

const getClient = async () => {
    // SQLite doesn't really use pools/clients in the same way for local dev
    return {
        query,
        release: () => {}
    };
};

module.exports = { pool: db, query, getClient };
