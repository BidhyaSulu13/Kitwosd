import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    category: { type: String, required: true },
    date: { type: String, required: true },
    title: { type: String, required: true },
    excerpt: { type: String, required: true },
    image: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
  },
  { strict: false, timestamps: true }
);

export default mongoose.model('Article', articleSchema);
