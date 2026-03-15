const http = require('http');

function makeRequest(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(body) }); }
        catch { resolve({ status: res.statusCode, data: body }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function run() {
  const email = 'logesh@test.com';
  const password = 'Password123!';
  const username = 'logesh';

  // 1. Register
  console.log('=== REGISTER ===');
  const regBody = JSON.stringify({ email, password, username, full_name: 'Logesh Test', role: 'athlete' });
  const reg = await makeRequest({
    hostname: 'localhost', port: 5000, path: '/api/auth/register', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(regBody) }
  }, regBody);
  console.log('Status:', reg.status);
  console.log('User:', JSON.stringify(reg.data.user, null, 2));

  // 2. Login
  console.log('\n=== LOGIN ===');
  const loginBody = JSON.stringify({ email, password });
  const login = await makeRequest({
    hostname: 'localhost', port: 5000, path: '/api/auth/login', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(loginBody) }
  }, loginBody);
  console.log('Status:', login.status);
  console.log('User:', JSON.stringify(login.data.user, null, 2));
  console.log('Has accessToken:', !!login.data.accessToken);
  console.log('is_email_verified:', login.data.user?.is_email_verified);
  console.log('Type of is_email_verified:', typeof login.data.user?.is_email_verified);

  // 3. Register again (should fail with "already exists")
  console.log('\n=== REGISTER AGAIN (expect error) ===');
  const reg2 = await makeRequest({
    hostname: 'localhost', port: 5000, path: '/api/auth/register', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(regBody) }
  }, regBody);
  console.log('Status:', reg2.status);
  console.log('Error:', reg2.data.error || reg2.data);
}

run().catch(console.error);
