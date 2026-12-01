import express from 'express';
import ChatMessage from '../models/ChatMessage.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/chat/members - List team members for tagging in chat
router.get('/members', protect, async (req, res) => {
  try {
    const members = await User.find()
      .select('name role designation department')
      .sort({ role: 1, name: 1 });
    res.json(members);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/chat - Fetch general messages + direct messages, and mark others' messages as seen
router.get('/', protect, async (req, res) => {
  try {
    const { siteId, markRead } = req.query;
    const filter = {
      $or: [
        { recipient: null },
        { recipient: req.user._id },
        { sender: req.user._id },
      ],
    };
    if (siteId && siteId !== 'all') {
      filter.site = siteId;
    }

    // Only mark messages as seen when the user actually opens the Chat Board
    if (markRead === 'true') {
      await ChatMessage.updateMany(
        {
          ...filter,
          sender: { $ne: req.user._id },
          readBy: { $ne: req.user._id },
        },
        { $addToSet: { readBy: req.user._id } }
      );
    }

    const messages = await ChatMessage.find(filter)
      .populate('sender', 'name role designation department')
      .populate('recipient', 'name role designation department')
      .populate('readBy', 'name role')
      .populate('site', 'siteName status')
      .sort({ createdAt: 1 })
      .limit(150);

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/chat - Send a text and/or image message
router.post('/', protect, async (req, res) => {
  try {
    const { text, image, siteId, recipientId } = req.body;

    if (!text?.trim() && !image) {
      return res.status(400).json({ message: 'Please enter a message or attach an image' });
    }

    const msg = await ChatMessage.create({
      sender: req.user._id,
      site: siteId || null,
      recipient: recipientId || null,
      text: text?.trim() || '',
      image: image || '',
    });

    const populated = await ChatMessage.findById(msg._id)
      .populate('sender', 'name role designation department')
      .populate('recipient', 'name role designation department')
      .populate('site', 'siteName status');

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/chat/:id/complete - Mark a chat message/conversation as complete (stops 2h reminders)
router.patch('/:id/complete', protect, async (req, res) => {
  try {
    const msg = await ChatMessage.findByIdAndUpdate(
      req.params.id,
      { isCompleted: true, completedAt: new Date() },
      { new: true }
    )
      .populate('sender', 'name role designation department')
      .populate('recipient', 'name role designation department')
      .populate('readBy', 'name role')
      .populate('site', 'siteName status');

    if (!msg) {
      return res.status(404).json({ message: 'Message not found' });
    }

    res.json(msg);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/chat/:id - Delete own message (or Admin can delete any)
router.delete('/:id', protect, async (req, res) => {
  try {
    const msg = await ChatMessage.findById(req.params.id);
    if (!msg) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (msg.sender.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this message' });
    }

    await msg.deleteOne();
    res.json({ message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
