const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, 'scorra.db');
const db = new sqlite3.Database(dbPath);

const testEmail = 'logesh@test.com';
const testPass = 'Password123!';

db.get('SELECT password_hash FROM users WHERE email = ?', [testEmail], async (err, row) => {
    if (err) {
        console.error('Error fetching user:', err.message);
    } else if (!row) {
        console.log('User not found:', testEmail);
        db.all('SELECT email FROM users LIMIT 5', (e, rows) => {
            console.log('Existing users:', rows);
            db.close();
        });
    } else {
        console.log('User found. Comparing hash...');
        try {
            const isMatch = await bcrypt.compare(testPass, row.password_hash);
            console.log('Password match for logesh@test.com:', isMatch);
        } catch (compErr) {
            console.error('Comparison error:', compErr.message);
        }
        db.close();
    }
});
