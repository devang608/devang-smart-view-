import mongoose from 'mongoose';

const clientFollowUpSchema = new mongoose.Schema(
  {
    clientName: {
      type: String,
      required: [true, 'Client name is required'],
      trim: true,
    },
    clientPhone: {
      type: String,
      required: [true, 'Client phone is required'],
      trim: true,
    },
    clientEmail: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    projectRequirement: {
      type: String,
      enum: [
        'Full Smart Home',
        'Lighting Automation',
        'HVAC & Climate',
        'Security & CCTV',
        'Audio & Home Theater',
        'Curtains & Blinds',
        'Networking & Intercom',
      ],
      default: 'Full Smart Home',
    },
    interactionType: {
      type: String,
      enum: ['call', 'meeting', 'demo', 'quotation'],
      default: 'call',
    },
    meetingWith: {
      type: String,
      enum: ['Client', 'Architect', 'Interior Designer', 'Builder', 'Other'],
      default: 'Client',
    },
    architectOrOtherName: {
      type: String,
      trim: true,
      default: '',
    },
    stage: {
      type: String,
      enum: ['lead', 'in_discussion', 'meeting_scheduled', 'quotation_sent', 'won', 'lost'],
      default: 'lead',
    },
    estimatedValue: {
      type: Number,
      min: 0,
      default: 0,
    },
    followUpDate: {
      type: Date,
      default: Date.now,
    },
    nextFollowUpDate: {
      type: Date,
      default: null,
    },
    summary: {
      type: String,
      required: [true, 'Discussion summary is required'],
      trim: true,
    },
    outcome: {
      type: String,
      trim: true,
      default: '',
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    convertedSite: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Site',
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('ClientFollowUp', clientFollowUpSchema);
