import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    label: { type: String, required: true },
    desc: { type: String, required: true },
    specLabel: { type: String, default: '' },
    specValue: { type: String, default: '' },
    image: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
  },
  { strict: false, timestamps: true }
);

export default mongoose.model('Service', serviceSchema);
