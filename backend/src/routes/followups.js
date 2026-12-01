import express from 'express';
import FollowUp from '../models/FollowUp.js';
import Site from '../models/Site.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/followups - Admin sees all follow-up reports; User sees only their own submissions
router.get('/', protect, async (req, res) => {
  try {
    const { siteId } = req.query;
    const filter = {};

    if (siteId) {
      filter.site = siteId;
    }

    if (req.user.role !== 'admin') {
      filter.submittedBy = req.user._id;
    }

    const followUps = await FollowUp.find(filter)
      .populate('site', 'siteName clientName city status progress systemType')
      .populate('submittedBy', 'name email phone designation')
      .sort({ visitDate: -1, createdAt: -1 });

    res.json(followUps);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/followups - User (or Admin) submits a site follow-up detail report
router.post('/', protect, async (req, res) => {
  try {
    const {
      siteId,
      visitDate,
      workDone,
      devicesInstalled,
      pendingItems,
      issuesFaced,
      siteStatusUpdate,
      progressUpdate,
      nextFollowUpDate,
      remarks,
    } = req.body;

    if (!siteId || !workDone || !siteStatusUpdate) {
      return res.status(400).json({
        message: 'Site, work done, and site status update are required',
      });
    }

    const site = await Site.findById(siteId);
    if (!site) {
      return res.status(404).json({ message: 'Selected site not found' });
    }

    const progressVal =
      siteStatusUpdate === 'completed'
        ? 100
        : progressUpdate !== undefined
        ? Math.min(100, Math.max(0, Number(progressUpdate)))
        : site.progress;

    const followUp = await FollowUp.create({
      site: siteId,
      submittedBy: req.user._id,
      visitDate: visitDate || new Date(),
      workDone,
      devicesInstalled: devicesInstalled || '',
      pendingItems: pendingItems || '',
      issuesFaced: issuesFaced || '',
      siteStatusUpdate,
      progressUpdate: progressVal,
      nextFollowUpDate: nextFollowUpDate || null,
      remarks: remarks || '',
    });

    // Sync latest status, progress, nextFollowUpDate, and updateCount onto the Site document
    site.status = siteStatusUpdate;
    site.progress = progressVal;
    site.updateCount = (site.updateCount || 0) + 1;
    if (nextFollowUpDate) {
      site.nextFollowUpDate = nextFollowUpDate;
    }
    await site.save();

    const populated = await FollowUp.findById(followUp._id)
      .populate('site', 'siteName clientName city status progress systemType')
      .populate('submittedBy', 'name email designation');

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
