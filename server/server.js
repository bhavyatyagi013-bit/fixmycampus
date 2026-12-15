require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { connectDB } = require('./config/db');
const { protect } = require('./middleware/auth');
const User = require('./models/User');
const { seedDemo } = require('./utils/seedData');

const app = express();
app.use(cors());
app.use(express.json({ limit: '6mb' })); // room for compressed photos
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

app.get('/api/status', (req, res) => res.json({ status: 'ok', app: 'FixMyCampus API', db: app.locals.dbMode }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/issues', protect, require('./routes/issues'));
app.use('/api/users', protect, require('./routes/users'));
app.use('/api/buildings', protect, require('./routes/buildings'));
app.use('/api/notifications', protect, require('./routes/notifications'));
app.use('/api/stats', protect, require('./routes/stats'));

if (process.env.NODE_ENV === 'production') {
  const dist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use('/api', (req, res) => res.status(404).json({ message: `No route for ${req.method} ${req.originalUrl}` }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Upload is too large. Use a smaller photo.' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 5000;

(async () => {
  const { memory } = await connectDB();
  app.locals.dbMode = memory ? 'in-memory' : 'mongodb';
  if (process.env.AUTO_SEED !== 'false' && (await User.countDocuments()) === 0) {
    console.log('Database is empty, loading demo data…');
    await seedDemo();
  }
  app.listen(PORT, () => console.log(`✔ FixMyCampus API running on http://localhost:${PORT}`));
})();
