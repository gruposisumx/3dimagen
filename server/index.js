const express = require('express');
const cors = require('cors');
const axios = require('axios');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});
// Storage for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB limit
});

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/models', express.static(path.join(__dirname, 'models')));

// Routes
app.use('/api/payments', require('./routes/payments'));
app.use('/api/generations', require('./routes/generations'));

// User profile routes
app.get('/api/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    // This would typically use Supabase service role key
    // For now, return a basic response
    res.json({
      success: true,
      message: 'Profile endpoint available'
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});
// Test API connections
app.post('/api/test-connection', async (req, res) => {
  const { service, apiKey } = req.body;
  
  try {
    let result = { success: false, message: 'Unknown service' };
    
    switch (service) {
      case 'STABILITY_AI':
        try {
          const response = await axios.get('https://api.stability.ai/v1/user/account', {
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Accept': 'application/json'
            },
            timeout: 10000
          });
          result = {
            success: response.status === 200,
            message: response.status === 200 ? 'Stability AI connection successful' : 'Connection failed'
          };
        } catch (error) {
          result = {
            success: false,
            message: error.response?.status === 401 ? 'Invalid API key' : `Connection failed: ${error.message}`
          };
        }
        break;
        
      case 'REPLICATE':
        try {
          const response = await axios.get('https://api.replicate.com/v1/account', {
            headers: {
              'Authorization': `Token ${apiKey}`,
              'Accept': 'application/json'
            },
            timeout: 10000
          });
          result = {
            success: response.status === 200,
            message: response.status === 200 ? 'Replicate connection successful' : 'Connection failed'
          };
        } catch (error) {
          result = {
            success: false,
            message: error.response?.status === 401 ? 'Invalid API key' : `Connection failed: ${error.message}`
          };
        }
        break;
        
      case 'HUGGINGFACE':
        try {
          const response = await axios.get('https://huggingface.co/api/whoami', {
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Accept': 'application/json'
            },
            timeout: 10000
          });
          result = {
            success: response.status === 200,
            message: response.status === 200 ? 'Hugging Face connection successful' : 'Connection failed'
          };
        } catch (error) {
          result = {
            success: false,
            message: error.response?.status === 401 ? 'Invalid API key' : `Connection failed: ${error.message}`
          };
        }
        break;
        
      case 'CIVITAI':
        try {
          const headers = { 'Content-Type': 'application/json' };
          if (apiKey && apiKey.trim() !== '') {
            headers['Authorization'] = `Bearer ${apiKey}`;
          }
          
          const response = await axios.get('https://civitai.com/api/v1/models?limit=1&nsfw=false', {
            headers,
            timeout: 10000
          });
          
          result = {
            success: response.status === 200,
            message: response.status === 200 
              ? (apiKey ? 'CivitAI connection successful with API key' : 'CivitAI connection successful (no API key)')
              : 'Connection failed'
          };
        } catch (error) {
          result = {
            success: false,
            message: error.response?.status === 401 ? 'Invalid API key' : `Connection failed: ${error.message}`
          };
        }
        break;
    }
    
    res.json(result);
  } catch (error) {
    console.error('Test connection error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during connection test'
    });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});
app.listen(PORT, () => {
  console.log(`\n🚀 AI Media Generator Backend Server`);
  console.log(`📡 Running on: http://localhost:${PORT}`);
  console.log(`📁 Models directory: ${path.join(__dirname, 'models')}`);
  console.log(`📁 Uploads directory: ${path.join(__dirname, 'uploads')}`);
  console.log(`\n✨ Ready to generate images and videos!`);
});