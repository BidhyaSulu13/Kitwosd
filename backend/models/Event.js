import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    status: { type: String, default: 'upcoming' },
    format: { type: String, default: 'Workshop' },
    title: { type: String, required: true },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    time: { type: String, default: '' },
    location: { type: String, default: 'Lalitpur' },
    summary: { type: String, required: true },
    image: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
  },
  { strict: false, timestamps: true }
);

export default mongoose.model('Event', eventSchema);
