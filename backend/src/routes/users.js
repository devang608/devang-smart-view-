import express from 'express';
import User from '../models/User.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/users - Admin lists all users/engineers
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ role: 1, name: 1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/users - Admin creates a new field user or admin
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { name, email, password, phone, designation, department, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const user = await User.create({
      name,
      email,
      password,
      phone: phone || '',
      designation: designation || 'Site Engineer',
      department: department || (role === 'admin' ? 'Management' : 'Technical Team'),
      role: role === 'admin' ? 'admin' : 'user',
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      designation: user.designation,
      department: user.department,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
