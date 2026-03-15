
async function testAuth() {
  const baseUrl = 'http://127.0.0.1:5000/api/auth';
  
  console.log('--- Testing Registration (Invalid Data) ---');
  try {
    const res = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'invalid-email',
        password: 'short',
        username: 'user with spaces',
        full_name: 't',
        role: 'invalid-role'
      })
    });
    const data = await res.json();
    console.log('Reg Status (Invalid):', res.status);
    console.log('Reg Data (Invalid):', JSON.stringify(data, null, 2));
  } catch (err) {
    console.log('Reg Fetch Error (Invalid):', err.message);
  }

  console.log('\n--- Testing Registration (Valid-ish Data) ---');
  try {
    const res = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test' + Math.floor(Math.random() * 10000) + '@example.com',
        password: 'Password123!',
        username: 'testu' + Math.floor(Math.random() * 1000),
        full_name: 'Test Agent',
        role: 'athlete'
      })
    });
    const data = await res.json();
    console.log('Reg Status (Valid):', res.status);
    console.log('Reg Data (Valid):', JSON.stringify(data, null, 2));
  } catch (err) {
    console.log('Reg Fetch Error (Valid):', err.message);
  }

  console.log('\n--- Testing Login (Placeholder credentials) ---');
  try {
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'Password123!'
      })
    });
    const data = await res.json();
    console.log('Login Status:', res.status);
    console.log('Login Data:', JSON.stringify(data, null, 2));
  } catch (err) {
    console.log('Login Fetch Error:', err.message);
  }
}

testAuth();
