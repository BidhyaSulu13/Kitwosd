import mongoose from 'mongoose';

const admissionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' },
    courses: { type: [String], default: [] },
    shift: { type: String, required: true },
    mode: { type: String, required: true },
    receiptPath: { type: String, default: '' },
    receiptFormat: { type: String, default: '' },
    status: { type: String, default: 'pending' },
  },
  { timestamps: true }
);

export default mongoose.model('Admission', admissionSchema);
