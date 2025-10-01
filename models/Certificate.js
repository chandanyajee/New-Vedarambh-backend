import mongoose from 'mongoose';

const CertificateSchema = new mongoose.Schema({
  // Certificate basic info
  certificateId: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    required: true,
    default: 'Certificate of Completion'
  },

  // Relationship fields
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Certificate details
  issueDate: {
    type: Date,
    default: Date.now
  },
  expiryDate: {
    type: Date
  },
  grade: {
    type: String,
    enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D'],
    default: 'A'
  },
  finalScore: {
    type: Number,
    min: 0,
    max: 100
  },

  // Certificate content
  studentName: {
    type: String,
    required: true
  },
  courseName: {
    type: String,
    required: true
  },
  teacherName: {
    type: String,
    required: true
  },
  duration: {
    type: String // e.g., "4 weeks", "30 hours"
  },

  // Verification
  verificationCode: {
    type: String,
    required: true,
    unique: true
  },
  qrCodeUrl: {
    type: String
  },

  // Status
  status: {
    type: String,
    enum: ['active', 'revoked', 'expired'],
    default: 'active'
  },
  revokedReason: {
    type: String
  },

  // Metadata
  template: {
    type: String,
    enum: ['classic', 'modern', 'elegant', 'minimal'],
    default: 'classic'
  },
  language: {
    type: String,
    default: 'english'
  }

}, { timestamps: true });

// Pre-save middleware to generate certificate ID and verification code
CertificateSchema.pre('save', function(next) {
  if (!this.certificateId) {
    this.certificateId = 'VED' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 5).toUpperCase();
  }
  
  if (!this.verificationCode) {
    this.verificationCode = 'VC' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 3).toUpperCase();
  }
  
  next();
});

// Method to generate QR code URL (we'll implement this later)
CertificateSchema.methods.generateQRCode = function() {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-certificate/${this.verificationCode}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(verificationUrl)}`;
};

const Certificate = mongoose.model('Certificate', CertificateSchema);
export default Certificate;