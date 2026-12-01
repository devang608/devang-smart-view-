import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/User.js';
import { seedSampleData } from './seed.js';
import authRoutes from './routes/auth.js';
import siteRoutes from './routes/sites.js';
import followUpRoutes from './routes/followups.js';
import clientFollowUpRoutes from './routes/clientFollowUps.js';
import notificationRoutes from './routes/notifications.js';
import chatRoutes from './routes/chat.js';
import userRoutes from './routes/users.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Home Automation Follow-Up API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/sites', siteRoutes);
app.use('/api/followups', followUpRoutes);
app.use('/api/client-followups', clientFollowUpRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/users', userRoutes);

const PORT = process.env.PORT || 6005;

connectDB().then(async () => {
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    await seedSampleData();
    console.log('Database was empty — seeded default Admin, Users, Sites, and Follow-Ups.');
  }
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
