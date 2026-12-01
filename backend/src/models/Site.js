import mongoose from 'mongoose';

const siteSchema = new mongoose.Schema(
  {
    siteName: {
      type: String,
      required: [true, 'Site name is required'],
      trim: true,
    },
    clientName: {
      type: String,
      required: [true, 'Client name is required'],
      trim: true,
    },
    clientPhone: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: String,
      required: [true, 'Site address is required'],
      trim: true,
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    systemType: {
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
    status: {
      type: String,
      enum: ['working', 'upcoming', 'completed', 'pending'],
      default: 'upcoming',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    startDate: {
      type: Date,
      default: null,
    },
    expectedCompletionDate: {
      type: Date,
      default: null,
    },
    nextFollowUpDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updateCount: {
      type: Number,
      default: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Site', siteSchema);
