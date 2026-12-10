import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    tokenNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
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
      index: true,
    },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: String,
      required: true,
      index: true,
    },
    timeSlot: {
      type: String,
      required: true,
      trim: true,
    },
    visitType: {
      type: String,
      enum: ['Scheduled', 'Walk-In', 'Emergency'],
      default: 'Scheduled',
    },
    priority: {
      type: String,
      enum: ['Normal', 'Urgent', 'Emergency'],
      default: 'Normal',
    },
    reason: {
      type: String,
      trim: true,
      default: 'Outpatient consultation',
    },
    status: {
      type: String,
      enum: ['Confirmed', 'Checked-In', 'In Consultation', 'Completed', 'Cancelled', 'No-Show'],
      default: 'Confirmed',
      index: true,
    },
    queuePosition: {
      type: Number,
      default: null,
    },
    estimatedWaitMinutes: {
      type: Number,
      default: null,
    },
    checkedInAt: {
      type: Date,
    },
    startedAt: {
      type: Date,
    },
    completedAt: {
      type: Date,
    },
    cancelledAt: {
      type: Date,
    },
    cancelReason: {
      type: String,
      trim: true,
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

// Prevent double booking of the same doctor slot on the same date for active scheduled visits
appointmentSchema.index(
  { doctor: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      visitType: 'Scheduled',
      status: { $in: ['Confirmed', 'Checked-In', 'In Consultation'] },
    },
  }
);

// Prevent the same patient from booking two conflicting active appointments at the exact same slot
appointmentSchema.index(
  { patient: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['Confirmed', 'Checked-In', 'In Consultation'] },
    },
  }
);

// Guarantee unique daily queue token per department and date
appointmentSchema.index(
  { department: 1, date: 1, tokenNumber: 1 },
  { unique: true }
);

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;
