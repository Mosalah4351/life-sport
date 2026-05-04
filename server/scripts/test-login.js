const fetch = require('node-fetch');

async function login() {
  try {
    const response = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '01122334455', password: 'password123' })
    });
    console.log(response.status);
    console.log(await response.text());
  } catch (error) {
    console.error(error);
  }
}

login();
