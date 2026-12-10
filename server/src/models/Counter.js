import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    seq: {
      type: Number,
      default: 100,
    },
  },
  { timestamps: true }
);

const Counter = mongoose.model('Counter', counterSchema);
export default Counter;
