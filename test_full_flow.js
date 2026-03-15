const http = require('http');

async function run() {
    const timestamp = Date.now();
    const email = `test-${timestamp}@scorra.com`;
    const password = 'Password123!';
    const username = `user${timestamp}`;

    // 1. Register
    const regData = JSON.stringify({
        email, password, username,
        full_name: 'Test Final',
        role: 'athlete'
    });

    console.log('Registering:', email);
    await new Promise((resolve) => {
        const req = http.request({
            hostname: 'localhost', port: 5000, path: '/api/auth/register', method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': regData.length }
        }, (res) => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
                console.log('Reg Status:', res.statusCode);
                resolve();
            });
        });
        req.write(regData);
        req.end();
    });

    // 2. Login
    const loginData = JSON.stringify({ email, password });
    console.log('Logging in:', email);
    await new Promise((resolve) => {
        const req = http.request({
            hostname: 'localhost', port: 5000, path: '/api/auth/login', method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': loginData.length }
        }, (res) => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
                const parsed = JSON.parse(body);
                console.log('Login Response User:', JSON.stringify(parsed.user, null, 2));
                resolve();
            });
        });
        req.write(loginData);
        req.end();
    });
}

run();
