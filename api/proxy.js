const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PROXY_PORT || 3001;

// Enable CORS for localhost development
app.use(cors({
  origin: ['http://localhost:8081', 'http://localhost:19006'],
  credentials: true
}));

app.use(express.json());

// Proxy endpoint for device code request
app.post('/api/device/code', async (req, res) => {
  try {
    const response = await fetch('https://github.com/login/device/code', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(req.body)
    });

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Device code error:', error);
    res.status(500).json({ error: 'Failed to initiate device flow' });
  }
});

// Proxy endpoint for access token polling
app.post('/api/oauth/access_token', async (req, res) => {
  try {
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(req.body)
    });

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Access token error:', error);
    res.status(500).json({ error: 'Failed to poll for access token' });
  }
});

app.listen(PORT, () => {
  console.log(`Proxy server running on http://localhost:${PORT}`);
  console.log('Proxying GitHub Device Flow API requests with CORS support');
});
