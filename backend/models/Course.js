import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    label: { type: String, required: true },
    duration: { type: String, required: true },
    summary: { type: String, default: '' },
    image: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
  },
  { strict: false, timestamps: true }
);

export default mongoose.model('Course', courseSchema);
