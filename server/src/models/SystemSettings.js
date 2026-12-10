import mongoose from 'mongoose';

const systemSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    hospitalName: {
      type: String,
      default: 'MediQueue Medical Center',
      trim: true,
    },
    defaultConsultMins: {
      type: Number,
      default: 15,
      min: 5,
      max: 120,
    },
    maxWalkInsPerHour: {
      type: Number,
      default: 8,
      min: 1,
      max: 100,
    },
    autoNotifyQueueThreshold: {
      type: Number,
      default: 2,
      min: 1,
      max: 10,
    },
    smsRemindersEnabled: {
      type: Boolean,
      default: true,
    },
    allowSameDayReschedule: {
      type: Boolean,
      default: true,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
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

const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema);
export default SystemSettings;
