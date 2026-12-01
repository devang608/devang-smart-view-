import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Site from './models/Site.js';
import FollowUp from './models/FollowUp.js';
import ClientFollowUp from './models/ClientFollowUp.js';
import ChatMessage from './models/ChatMessage.js';

dotenv.config();

export const seedSampleData = async () => {
  // Management (Admin)
  await User.create({
    name: 'Keval V Shah',
    email: 'keval@smartview.com',
    password: 'keval@123',
    role: 'admin',
    phone: '+91 98765 43210',
    designation: 'Managing Director',
    department: 'Management',
  });

  // Marketing Team
  await User.create([
    {
      name: 'Manish Patel',
      email: 'manish@smartview.com',
      password: 'manish@123',
      role: 'user',
      phone: '+91 98250 10001',
      designation: 'Director',
      department: 'Marketing Team',
    },
    {
      name: 'Vishal Vandra',
      email: 'vishal@smartview.com',
      password: 'vishal@123',
      role: 'user',
      phone: '+91 98250 10002',
      designation: 'General Manager',
      department: 'Marketing Team',
    },
    {
      name: 'Amisha Purohint',
      email: 'amisha@smartview.com',
      password: 'amisha@123',
      role: 'user',
      phone: '+91 98250 10003',
      designation: 'BDM',
      department: 'Marketing Team',
    },
    {
      name: 'Jaydeep Chavda',
      email: 'jaydeep@smartview.com',
      password: 'jaydeep@123',
      role: 'user',
      phone: '+91 98250 10004',
      designation: 'Accountant',
      department: 'Marketing Team',
    },
  ]);

  // Technical Team
  await User.create([
    {
      name: 'Prasanjit Sahana',
      email: 'prasanjit@smartview.com',
      password: 'prasanjit@123',
      role: 'user',
      phone: '+91 98250 20001',
      designation: 'Technical Head',
      department: 'Technical Team',
    },
    {
      name: 'Kuldeep Nai',
      email: 'kuldeep@smartview.com',
      password: 'kuldeep@123',
      role: 'user',
      phone: '+91 98980 20002',
      designation: 'Technical Support',
      department: 'Technical Team',
    },
  ]);
};

// Run standalone if executed directly (`npm run seed`)
const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  (async () => {
    try {
      await connectDB();
      await ChatMessage.deleteMany({});
      await ClientFollowUp.deleteMany({});
      await FollowUp.deleteMany({});
      await Site.deleteMany({});
      await User.deleteMany({});
      await seedSampleData();
      console.log('Seed completed successfully! (Users only, 0 dummy sites/calls)');
      console.log('Admin login: keval@smartview.com / keval@123');
      console.log('User logins: <firstname>@smartview.com / <firstname>@123');
      await mongoose.disconnect();
    } catch (err) {
      console.error('Seed error:', err);
      process.exit(1);
    }
  })();
}
