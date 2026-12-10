import mongoose from 'mongoose';

const queueSchema = new mongoose.Schema(
  {
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      unique: true,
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
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    tokenNumber: {
      type: String,
      required: true,
      trim: true,
    },
    queueDate: {
      type: String,
      required: true,
      index: true,
    },
    position: {
      type: Number,
      required: true,
      min: 0,
    },
    estimatedWaitMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    priority: {
      type: String,
      enum: ['Normal', 'Urgent', 'Emergency'],
      default: 'Normal',
    },
    status: {
      type: String,
      enum: ['Waiting', 'Checked-in', 'In consultation', 'Completed', 'No-show', 'Cancelled'],
      default: 'Waiting',
      index: true,
    },
    calledAt: {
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

queueSchema.index({ doctor: 1, queueDate: 1, status: 1, position: 1 });
queueSchema.index({ department: 1, queueDate: 1, tokenNumber: 1 }, { unique: true });

const Queue = mongoose.model('Queue', queueSchema);
export default Queue;
