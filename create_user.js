const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const dbPath = path.join(__dirname, 'SCOORA-build', 'backend', 'scorra.db');
const db = new sqlite3.Database(dbPath);

async function create() {
    const email = 'logesh@test.com';
    const password = 'Password123!';
    const username = 'logesh';
    const fullName = 'Logesh';
    const role = 'athlete';

    const hash = await bcrypt.hash(password, 12);
    const id = uuidv4();

    db.run(`INSERT INTO users (id, email, password_hash, username, full_name, role, is_email_verified, is_onboarded) 
            VALUES (?, ?, ?, ?, ?, ?, 1, 1)`, 
            [id, email, hash, username, fullName, role], (err) => {
        if (err) {
            console.error('Error creating user:', err.message);
            if (err.message.includes('UNIQUE')) {
                console.log('User already exists. Updating password...');
                db.run('UPDATE users SET password_hash = ?, is_email_verified = 1, is_onboarded = 1 WHERE email = ?', [hash, email], (err2) => {
                    if (err2) console.error('Update failed:', err2.message);
                    else console.log('User updated successfully.');
                    db.close();
                });
            } else {
                db.close();
            }
        } else {
            console.log('User created successfully.');
            
            // Create profile
            const profileId = uuidv4();
            db.run('INSERT INTO athlete_profiles (id, user_id) VALUES (?, ?)', [profileId, id], (err3) => {
                if (err3) console.error('Profile creation failed:', err3.message);
                else console.log('Athlete profile created.');
                db.close();
            });
        }
    });
}

create();
