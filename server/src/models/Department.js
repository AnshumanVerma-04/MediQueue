import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Department code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 6,
    },
    floor: {
      type: String,
      default: 'Floor 1',
      trim: true,
    },
    wing: {
      type: String,
      default: 'Wing A',
      trim: true,
    },
    headDoctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
    },
    description: {
      type: String,
      default: '',
    },
    services: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['Operational', 'High Volume', 'Maintenance'],
      default: 'Operational',
    },
    avgWaitMinutes: {
      type: Number,
      default: 12,
      min: 0,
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

const Department = mongoose.model('Department', departmentSchema);
export default Department;
