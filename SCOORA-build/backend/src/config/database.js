const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, '..', '..', 'scorra.db');
const db = new sqlite3.Database(dbPath);

// Promisify query for compatibility with existing code
const query = (text, params = []) => {
    // Convert $1, $2... to ? and handle parameter mapping
    let sqliteSql = text;
    const usedParams = [];
    const matches = text.match(/\$(\d+)/g);
    
    if (matches) {
        // Find all unique indices used in the query
        const indices = [...new Set(matches.map(m => parseInt(m.substring(1))))].sort((a, b) => a - b);
        
        // Replace $1, $2... with ? and prepare usedParams in the order they appear
        sqliteSql = text.replace(/\$(\d+)/g, (match, p1) => {
            const index = parseInt(p1) - 1;
            let val = params[index];
            if (val instanceof Date) val = val.toISOString();
            usedParams.push(val);
            return '?';
        });
    } else {
        usedParams.push(...params.map(v => v instanceof Date ? v.toISOString() : v));
    }

    const command = sqliteSql.trim().toUpperCase();
    
    return new Promise((resolve, reject) => {
        // Use db.all if it's a SELECT or has a RETURNING clause
        if (command.startsWith('SELECT') || sqliteSql.includes('RETURNING')) {
            db.all(sqliteSql, usedParams, (err, rows) => {
                if (err) return reject(err);
                resolve({ rows, rowCount: rows.length });
            });
        } else {
            db.run(sqliteSql, usedParams, function(err) {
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
