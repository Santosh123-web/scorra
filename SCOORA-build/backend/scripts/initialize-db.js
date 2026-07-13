const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '..', 'scorra.db');
const schemaPath = path.join(__dirname, '..', 'database', 'schema.sqlite.sql');

async function initialize() {
  console.log('Ensuring SQLite schema at:', dbPath);
  const dbExists = fs.existsSync(dbPath);
  const db = new sqlite3.Database(dbPath);
  const schema = fs.readFileSync(schemaPath, 'utf8');

  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('PRAGMA foreign_keys = ON;');
      db.exec(schema, (err) => {
        if (err) {
          console.error('Error applying schema:', err);
          reject(err);
        } else {
          console.log(dbExists ? 'Schema verified/updated.' : 'Database initialized.');
          db.close();
          resolve();
        }
      });
    });
  });
}

if (require.main === module) {
  initialize();
}

module.exports = initialize;
