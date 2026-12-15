// Reset the database and load demo data:  npm run seed
require('dotenv').config();
const { connectDB, disconnectDB } = require('./config/db');
const { seedDemo } = require('./utils/seedData');

(async () => {
  const { memory } = await connectDB();
  if (memory) {
    console.log('Note: you are on the in-memory database, which the API also auto-seeds on start. Nothing to do here.');
  } else {
    await seedDemo({ reset: true });
  }
  await disconnectDB();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
