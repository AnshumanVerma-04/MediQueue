import mongoose from 'mongoose';

const waitlistEntrySchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    preferredDate: {
      type: String,
      required: true,
      index: true,
    },
    preferredSlots: {
      type: [String],
      default: [],
    },
    reason: {
      type: String,
      trim: true,
      default: 'Outpatient consultation',
    },
    status: {
      type: String,
      enum: ['Active', 'Offered', 'Claiming', 'Accepted', 'Rejected', 'Expired'],
      default: 'Active',
      index: true,
    },
    offeredSlot: {
      type: String,
      default: '',
    },
    offeredDate: {
      type: String,
      default: '',
    },
    sourceCancelledAppointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
    },
    offerExpiresAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

waitlistEntrySchema.index({ doctor: 1, preferredDate: 1, status: 1, createdAt: 1 });

const WaitlistEntry = mongoose.model('WaitlistEntry', waitlistEntrySchema);
export default WaitlistEntry;
