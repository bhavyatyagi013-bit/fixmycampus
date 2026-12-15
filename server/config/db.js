const mongoose = require('mongoose');

let memoryServer = null;

// Connects to MONGO_URI. If that fails (MongoDB not installed / not running),
// falls back to an in-memory MongoDB so the project still runs for a demo.
async function connectDB() {
  const uri = process.env.MONGO_URI;
  const forceMemory = process.env.USE_MEMORY_DB === 'true';

  if (uri && !forceMemory) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      console.log(`✔ MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
      return { memory: false };
    } catch (err) {
      console.warn(`✖ Could not connect to MongoDB at ${uri}`);
      console.warn(`  Reason: ${err.message}`);
      console.warn('  Falling back to the built-in in-memory database…');
    }
  }

  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri('fixmycampus'));
    console.log('✔ Using in-memory MongoDB (data resets when the server restarts)');
    return { memory: true };
  } catch (err) {
    console.error('✖ In-memory MongoDB could not start:', err.message);
    console.error('  Install/start MongoDB or set MONGO_URI to a MongoDB Atlas connection string in server/.env');
    process.exit(1);
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}

module.exports = { connectDB, disconnectDB };
