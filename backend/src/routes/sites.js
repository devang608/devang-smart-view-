import express from 'express';
import Site from '../models/Site.js';
import FollowUp from '../models/FollowUp.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/sites/summary - Admin dashboard KPI counts
router.get('/summary', protect, adminOnly, async (req, res) => {
  try {
    const activeFilter = { isDeleted: { $ne: true } };
    const [total, working, upcoming, completed, pending, totalFollowUps, recycleCount] =
      await Promise.all([
        Site.countDocuments(activeFilter),
        Site.countDocuments({ ...activeFilter, status: 'working' }),
        Site.countDocuments({ ...activeFilter, status: 'upcoming' }),
        Site.countDocuments({ ...activeFilter, status: 'completed' }),
        Site.countDocuments({ ...activeFilter, status: 'pending' }),
        FollowUp.countDocuments(),
        Site.countDocuments({ isDeleted: true }),
      ]);

    res.json({
      total,
      working,
      upcoming,
      completed,
      pending,
      totalFollowUps,
      recycleCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/sites - Get active sites (or Recycle Bin when deleted=true)
router.get('/', protect, async (req, res) => {
  try {
    const { status, search, assignedTo, deleted } = req.query;
    const filter = deleted === 'true' ? { isDeleted: true } : { isDeleted: { $ne: true } };

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (assignedTo) {
      filter.assignedTo = assignedTo;
    }

    if (search) {
      filter.$or = [
        { siteName: { $regex: search, $options: 'i' } },
        { clientName: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
      ];
    }

    const sites = await Site.find(filter)
      .populate('assignedTo', 'name email phone designation')
      .populate('createdBy', 'name role')
      .sort({ updatedAt: -1 });

    const siteIds = sites.map((s) => s._id);
    const followUps = await FollowUp.find({ site: { $in: siteIds } })
      .populate('submittedBy', 'name email designation')
      .sort({ createdAt: -1 });

    const followUpMap = new Map();
    for (const fu of followUps) {
      const key = fu.site.toString();
      if (!followUpMap.has(key)) {
        followUpMap.set(key, { count: 0, latest: fu });
      }
      followUpMap.get(key).count += 1;
    }

    const enriched = sites.map((site) => {
      const info = followUpMap.get(site._id.toString());
      return {
        ...site.toObject(),
        followUpCount: info ? info.count : 0,
        latestFollowUp: info ? info.latest : null,
      };
    });

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/sites/:id - Admin-only full site report + follow-up timeline
router.get('/:id', protect, adminOnly, async (req, res) => {
  try {
    const site = await Site.findById(req.params.id)
      .populate('assignedTo', 'name email phone designation')
      .populate('createdBy', 'name role');

    if (!site) {
      return res.status(404).json({ message: 'Site not found' });
    }

    const followUps = await FollowUp.find({ site: site._id })
      .populate('submittedBy', 'name email phone designation')
      .sort({ visitDate: -1, createdAt: -1 });

    res.json({ site, followUps });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/sites - Create a new home automation site
router.post('/', protect, async (req, res) => {
  try {
    const {
      siteName,
      clientName,
      clientPhone,
      address,
      city,
      systemType,
      status,
      priority,
      progress,
      assignedTo,
      startDate,
      expectedCompletionDate,
      nextFollowUpDate,
      notes,
    } = req.body;

    if (!siteName || !clientName || !address) {
      return res.status(400).json({ message: 'Site name, client name, and address are required' });
    }

    const site = await Site.create({
      siteName,
      clientName,
      clientPhone: clientPhone || '',
      address,
      city: city || '',
      systemType: systemType || 'Full Smart Home',
      status: status || 'upcoming',
      priority: priority || 'medium',
      progress: Number(progress) || 0,
      assignedTo: req.user.role === 'admin' ? assignedTo || null : req.user._id,
      startDate: startDate || null,
      expectedCompletionDate: expectedCompletionDate || null,
      nextFollowUpDate: nextFollowUpDate || null,
      notes: notes || '',
      createdBy: req.user._id,
    });

    const populated = await Site.findById(site._id).populate('assignedTo', 'name email designation');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/sites/:id - Update site details, status, or assignment
router.patch('/:id', protect, async (req, res) => {
  try {
    const adminFields = [
      'siteName',
      'clientName',
      'clientPhone',
      'address',
      'city',
      'systemType',
      'status',
      'priority',
      'progress',
      'assignedTo',
      'startDate',
      'expectedCompletionDate',
      'nextFollowUpDate',
      'notes',
    ];
    const userFields = [
      'siteName',
      'clientName',
      'clientPhone',
      'address',
      'city',
      'systemType',
      'notes',
    ];
    const allowedFields = req.user.role === 'admin' ? adminFields : userFields;

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.status === 'completed' && updates.progress === undefined) {
      updates.progress = 100;
    }

    const site = await Site.findByIdAndUpdate(
      req.params.id,
      { $set: updates, $inc: { updateCount: 1 } },
      {
        new: true,
        runValidators: true,
      }
    ).populate('assignedTo', 'name email designation');

    if (!site) {
      return res.status(404).json({ message: 'Site not found' });
    }

    res.json(site);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/sites/:id - Move a site to Recycle Bin (soft delete)
router.delete('/:id', protect, async (req, res) => {
  try {
    const site = await Site.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );
    if (!site) {
      return res.status(404).json({ message: 'Site not found' });
    }

    res.json({ message: 'Site moved to Recycle Bin', site });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/sites/:id/restore - Restore a site from Recycle Bin
router.post('/:id/restore', protect, async (req, res) => {
  try {
    const site = await Site.findByIdAndUpdate(
      req.params.id,
      { isDeleted: false, deletedAt: null },
      { new: true }
    );
    if (!site) {
      return res.status(404).json({ message: 'Site not found' });
    }

    res.json({ message: 'Site restored successfully', site });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/sites/:id/permanent - Admin permanently deletes a site and its follow-ups
router.delete('/:id/permanent', protect, adminOnly, async (req, res) => {
  try {
    const site = await Site.findById(req.params.id);
    if (!site) {
      return res.status(404).json({ message: 'Site not found' });
    }

    await FollowUp.deleteMany({ site: site._id });
    await site.deleteOne();

    res.json({ message: 'Site permanently deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
