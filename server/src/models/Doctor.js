import mongoose from 'mongoose';

const breakWindowSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    start: { type: String, required: true },
    end: { type: String, required: true },
    isActive: { type: Boolean, default: false },
  },
  { _id: true }
);

const doctorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true,
    },
    specialty: {
      type: String,
      required: true,
      trim: true,
    },
    licenseNumber: {
      type: String,
      trim: true,
      default: '',
    },
    experienceYears: {
      type: Number,
      default: 1,
      min: 0,
    },
    roomNumber: {
      type: String,
      required: true,
      trim: true,
    },
    consultationFee: {
      type: Number,
      default: 100,
      min: 0,
    },
    bio: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    availabilityStatus: {
      type: String,
      enum: ['Available', 'In Consultation', 'On Break', 'Offline'],
      default: 'Available',
      index: true,
    },
    avgConsultMinutes: {
      type: Number,
      default: 15,
      min: 5,
      max: 120,
    },
    completedConsultationsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    delayMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    delayReason: {
      type: String,
      default: '',
      trim: true,
    },
    workingDays: {
      type: [Number], // 0 = Sun ... 6 = Sat
      default: [1, 2, 3, 4, 5, 6],
    },
    workingHours: {
      start: { type: String, default: '08:30 AM' },
      end: { type: String, default: '05:00 PM' },
    },
    slots: {
      type: [String],
      default: ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:15 AM', '02:00 PM', '02:30 PM', '03:15 PM'],
    },
    breaks: {
      type: [breakWindowSchema],
      default: [],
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

const Doctor = mongoose.model('Doctor', doctorSchema);
export default Doctor;
