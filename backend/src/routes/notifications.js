import express from 'express';
import Site from '../models/Site.js';
import FollowUp from '../models/FollowUp.js';
import ClientFollowUp from '../models/ClientFollowUp.js';
import ChatMessage from '../models/ChatMessage.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/notifications - Live notifications for Admin or Field User
router.get('/', protect, async (req, res) => {
  try {
    const notifications = [];

    if (req.user.role === 'admin') {
      const [recentSiteFollowUps, recentClientFollowUps, pendingSites] = await Promise.all([
        FollowUp.find()
          .populate('site', 'siteName status')
          .populate('submittedBy', 'name')
          .sort({ createdAt: -1 })
          .limit(5),
        ClientFollowUp.find()
          .populate('submittedBy', 'name')
          .sort({ createdAt: -1 })
          .limit(5),
        Site.find({ status: 'pending' }).sort({ updatedAt: -1 }).limit(3),
      ]);

      for (const fu of recentSiteFollowUps) {
        notifications.push({
          id: `fu-${fu._id}`,
          type: 'site_followup',
          title: `${fu.submittedBy?.name || 'Engineer'} updated ${fu.site?.siteName || 'a site'}`,
          message: `${fu.workDone} (${fu.progressUpdate}% • ${fu.siteStatusUpdate})`,
          time: fu.createdAt,
          targetView: 'sites',
          targetId: fu.site?._id || null,
        });
      }

      for (const cf of recentClientFollowUps) {
        notifications.push({
          id: `cf-${cf._id}`,
          type: 'client_followup',
          title: `${cf.interactionType.toUpperCase()} with ${cf.clientName} (${cf.meetingWith || 'Client'})`,
          message: `Logged by ${cf.submittedBy?.name || 'Team'} — ${cf.summary}`,
          time: cf.createdAt,
          targetView: 'clients',
          targetId: cf._id,
        });
      }

      for (const ps of pendingSites) {
        notifications.push({
          id: `pending-${ps._id}`,
          type: 'pending_alert',
          title: `Pending Site: ${ps.siteName}`,
          message: `Client: ${ps.clientName}${ps.city ? ` (${ps.city})` : ''} requires follow-up attention.`,
          time: ps.updatedAt,
          targetView: 'sites',
          targetId: ps._id,
        });
      }
    } else {
      const [assignedSites, myFollowUps, myClientFollowUps] = await Promise.all([
        Site.find({
          $or: [{ assignedTo: req.user._id }, { assignedTo: null }],
          status: { $in: ['working', 'pending', 'upcoming'] },
        })
          .sort({ nextFollowUpDate: 1, updatedAt: -1 })
          .limit(5),
        FollowUp.find({ submittedBy: req.user._id })
          .populate('site', 'siteName')
          .sort({ createdAt: -1 })
          .limit(3),
        ClientFollowUp.find({ submittedBy: req.user._id })
          .sort({ createdAt: -1 })
          .limit(3),
      ]);

      for (const s of assignedSites) {
        notifications.push({
          id: `site-${s._id}`,
          type: s.status === 'pending' ? 'pending_alert' : 'site_followup',
          title: `${s.status === 'pending' ? 'Pending' : 'Active'} Site: ${s.siteName}`,
          message: `Client: ${s.clientName} • Progress: ${s.progress}%`,
          time: s.nextFollowUpDate || s.updatedAt,
          targetView: 'site-form',
          targetId: s._id,
        });
      }

      for (const fu of myFollowUps) {
        notifications.push({
          id: `myfu-${fu._id}`,
          type: 'site_followup',
          title: `Report Synced: ${fu.site?.siteName || 'Site'}`,
          message: fu.workDone,
          time: fu.createdAt,
          targetView: 'site-form',
          targetId: fu._id,
        });
      }

      for (const cf of myClientFollowUps) {
        notifications.push({
          id: `mycf-${cf._id}`,
          type: 'client_followup',
          title: `${cf.meetingWith || 'Client'} ${cf.interactionType}: ${cf.clientName}`,
          message: cf.summary,
          time: cf.createdAt,
          targetView: 'client-form',
          targetId: cf._id,
        });
      }
    }

    // Include chat messages directed to this user or general team chat from others
    const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
    const now = Date.now();

    const chatMessages = await ChatMessage.find({
      sender: { $ne: req.user._id },
      $or: [{ recipient: req.user._id }, { recipient: null }],
    })
      .populate('sender', 'name role designation')
      .populate('site', 'siteName')
      .sort({ createdAt: -1 })
      .limit(8);

    for (const cm of chatMessages) {
      const isDirect = cm.recipient && cm.recipient.toString() === req.user._id.toString();

      // Check if user already replied after this message
      const hasReplied = await ChatMessage.exists({
        sender: req.user._id,
        createdAt: { $gt: cm.createdAt },
      });

      const ageMs = now - new Date(cm.createdAt).getTime();
      const isOverdueReminder = !cm.isCompleted && !hasReplied && ageMs >= TWO_HOURS_MS;

      notifications.push({
        id: isOverdueReminder ? `chat-2h-${cm._id}` : `chat-${cm._id}`,
        type: 'chat_message',
        isDirect: isDirect || isOverdueReminder,
        isOverdueReminder,
        title: isOverdueReminder
          ? `2h+ Reply Reminder: ${cm.sender?.name || 'Team'}`
          : isDirect
          ? `Reminder: Message from ${cm.sender?.name || 'Team'}`
          : `Chat from ${cm.sender?.name || 'Team'}${cm.site ? ` (${cm.site.siteName})` : ''}`,
        message: isOverdueReminder
          ? `No reply for 2+ hours: ${cm.text || 'Sent an image'}`
          : cm.text || (cm.image ? 'Sent a site photo attachment' : 'New message'),
        time: cm.createdAt,
        targetView: 'chat',
        targetId: cm._id,
      });
    }

    notifications.sort((a, b) => {
      if (Boolean(a.isOverdueReminder) !== Boolean(b.isOverdueReminder)) {
        return a.isOverdueReminder ? -1 : 1;
      }
      return new Date(b.time) - new Date(a.time);
    });
    res.json(notifications.slice(0, 12));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
