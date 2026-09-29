const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { isNetlifyRuntime } = require('./config/runtime');
const getMemoryPhotoStore = require('./config/blobStore');
const authRoutes = require('./routes/authRoutes');
const tripRoutes = require('./routes/tripRoutes');
const placeRoutes = require('./routes/placeRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/uploads/:filename', async (req, res, next) => {
  if (!isNetlifyRuntime) return next();

  try {
    const store = await getMemoryPhotoStore();
    const entry = await store.getWithMetadata(
      req.params.filename,
      { type: 'arrayBuffer' }
    );

    if (!entry || !entry.data) {
      return res.status(404).json({
        success: false,
        message: 'Photo not found'
      });
    }

    res.set('Content-Type', entry.metadata?.contentType || 'application/octet-stream');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(Buffer.from(entry.data));
  } catch (error) {
    return next(error);
  }
});

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Vana backend is running'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/places', placeRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`
  });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  connectDB().finally(() => {
    app.listen(PORT, () => {
      console.log(`🌿 Vana backend server running on port ${PORT}`);
      console.log(`📡 Health endpoint: http://localhost:${PORT}/api/health`);
    });
  });
}

module.exports = app;