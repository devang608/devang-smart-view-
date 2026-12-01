import express from 'express';
import ClientFollowUp from '../models/ClientFollowUp.js';
import Site from '../models/Site.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/client-followups/summary - Admin pipeline KPIs
router.get('/summary', protect, adminOnly, async (req, res) => {
  try {
    const [total, calls, meetings, won, allDocs] = await Promise.all([
      ClientFollowUp.countDocuments(),
      ClientFollowUp.countDocuments({ interactionType: 'call' }),
      ClientFollowUp.countDocuments({ interactionType: 'meeting' }),
      ClientFollowUp.countDocuments({ stage: 'won' }),
      ClientFollowUp.find({ stage: { $ne: 'lost' } }).select('estimatedValue'),
    ]);

    const pipelineValue = allDocs.reduce((acc, doc) => acc + (doc.estimatedValue || 0), 0);

    res.json({ total, calls, meetings, won, pipelineValue });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/client-followups - Admin sees all; User sees their own submissions
router.get('/', protect, async (req, res) => {
  try {
    const { interactionType, stage, meetingWith, search } = req.query;
    const filter = {};

    if (req.user.role !== 'admin') {
      filter.submittedBy = req.user._id;
    }

    if (interactionType && interactionType !== 'all') {
      filter.interactionType = interactionType;
    }

    if (meetingWith && meetingWith !== 'all') {
      filter.meetingWith = meetingWith;
    }

    if (stage && stage !== 'all') {
      filter.stage = stage;
    }

    if (search) {
      filter.$or = [
        { clientName: { $regex: search, $options: 'i' } },
        { clientPhone: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { summary: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await ClientFollowUp.find(filter)
      .populate('submittedBy', 'name email designation')
      .populate('convertedSite', 'siteName status progress')
      .sort({ followUpDate: -1, createdAt: -1 });

    res.json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/client-followups - User or Admin logs a client call / meeting / demo
router.post('/', protect, async (req, res) => {
  try {
    const {
      clientName,
      clientPhone,
      clientEmail,
      city,
      address,
      projectRequirement,
      interactionType,
      meetingWith,
      architectOrOtherName,
      stage,
      estimatedValue,
      followUpDate,
      nextFollowUpDate,
      summary,
      outcome,
    } = req.body;

    if (!clientName || !clientPhone || !summary) {
      return res.status(400).json({
        message: 'Client name, phone, and discussion summary are required',
      });
    }

    const item = await ClientFollowUp.create({
      clientName,
      clientPhone,
      clientEmail: clientEmail || '',
      city: city || '',
      address: address || '',
      projectRequirement: projectRequirement || 'Full Smart Home',
      interactionType: interactionType || 'call',
      meetingWith: meetingWith || 'Client',
      architectOrOtherName: architectOrOtherName || '',
      stage: stage || 'lead',
      estimatedValue: Number(estimatedValue) || 0,
      followUpDate: followUpDate || new Date(),
      nextFollowUpDate: nextFollowUpDate || null,
      summary,
      outcome: outcome || '',
      submittedBy: req.user._id,
    });

    const populated = await ClientFollowUp.findById(item._id).populate(
      'submittedBy',
      'name email designation'
    );

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/client-followups/:id - Update stage or notes
router.patch('/:id', protect, adminOnly, async (req, res) => {
  try {
    const allowed = ['stage', 'interactionType', 'nextFollowUpDate', 'outcome', 'summary', 'estimatedValue'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const updated = await ClientFollowUp.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
      .populate('submittedBy', 'name email designation')
      .populate('convertedSite', 'siteName status progress');

    if (!updated) {
      return res.status(404).json({ message: 'Client follow-up not found' });
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/client-followups/:id/convert - Admin converts a client deal into a live Site Project
router.post('/:id/convert', protect, adminOnly, async (req, res) => {
  try {
    const clientFollowUp = await ClientFollowUp.findById(req.params.id);
    if (!clientFollowUp) {
      return res.status(404).json({ message: 'Client follow-up not found' });
    }

    if (clientFollowUp.convertedSite) {
      return res.status(400).json({ message: 'Already converted to a site project' });
    }

    const { siteName, assignedTo } = req.body;

    const newSite = await Site.create({
      siteName: siteName || `${clientFollowUp.clientName} Residence`,
      clientName: clientFollowUp.clientName,
      clientPhone: clientFollowUp.clientPhone,
      address: clientFollowUp.address || clientFollowUp.city || 'Address to be updated',
      city: clientFollowUp.city || '',
      systemType: clientFollowUp.projectRequirement || 'Full Smart Home',
      status: 'upcoming',
      priority: 'high',
      progress: 5,
      assignedTo: assignedTo || clientFollowUp.submittedBy,
      nextFollowUpDate: clientFollowUp.nextFollowUpDate || null,
      notes: `Converted from Client Follow-Up: ${clientFollowUp.summary}`,
      createdBy: req.user._id,
    });

    clientFollowUp.stage = 'won';
    clientFollowUp.convertedSite = newSite._id;
    await clientFollowUp.save();

    const populated = await ClientFollowUp.findById(clientFollowUp._id)
      .populate('submittedBy', 'name email designation')
      .populate('convertedSite', 'siteName status progress');

    res.status(201).json({ clientFollowUp: populated, site: newSite });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
