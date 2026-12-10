import mongoose from 'mongoose';

const rescheduleOfferSchema = new mongoose.Schema(
  {
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      index: true,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    originalDoctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    recommendedOptions: [
      {
        doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' },
        doctorName: String,
        roomNumber: String,
        date: String,
        timeSlot: String,
      },
    ],
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Declined'],
      default: 'Pending',
      index: true,
    },
    chosenOption: {
      doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' },
      date: String,
      timeSlot: String,
    },
    respondedAt: {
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

const RescheduleOffer = mongoose.model('RescheduleOffer', rescheduleOfferSchema);
export default RescheduleOffer;
