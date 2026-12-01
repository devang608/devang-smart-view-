import mongoose from 'mongoose';

const followUpSchema = new mongoose.Schema(
  {
    site: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Site',
      required: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    visitDate: {
      type: Date,
      default: Date.now,
    },
    workDone: {
      type: String,
      required: [true, 'Work done description is required'],
      trim: true,
    },
    devicesInstalled: {
      type: String,
      trim: true,
      default: '',
    },
    pendingItems: {
      type: String,
      trim: true,
      default: '',
    },
    issuesFaced: {
      type: String,
      trim: true,
      default: '',
    },
    siteStatusUpdate: {
      type: String,
      enum: ['working', 'upcoming', 'completed', 'pending'],
      required: true,
    },
    progressUpdate: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    nextFollowUpDate: {
      type: Date,
      default: null,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

export default mongoose.model('FollowUp', followUpSchema);
