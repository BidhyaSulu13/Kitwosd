import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    target: { type: Number, required: true },
    suffix: { type: String, default: '' },
    label: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Milestone', milestoneSchema);
