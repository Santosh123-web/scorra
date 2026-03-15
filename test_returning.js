const db = require('./SCOORA-build/backend/src/config/database');
const { v4: uuidv4 } = require('uuid');

async function testReturning() {
    try {
        const id = uuidv4();
        console.log('Testing INSERT with RETURNING...');
        const result = await db.query(
            'INSERT INTO users (id, email, username, full_name) VALUES ($1, $2, $3, $4) RETURNING id, email',
            [id, `test-${Date.now()}@example.com`, `user-${Date.now()}`, 'Test User']
        );
        console.log('Result:', JSON.stringify(result, null, 2));
    } catch (err) {
        console.error('Error:', err.message);
        if (err.stack) console.error(err.stack);
    }
}

testReturning();
