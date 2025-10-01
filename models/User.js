import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['student', 'teacher', 'admin'],
    default: 'student'
  },
  profilePhoto: {
    type: String,
    default: ''
  },
  bio: {
    type: String,
    maxlength: 500
  },
  classGrade: {
    type: String,
    default: ''
  },
  age: {
    type: Number,
    min: 3,
    max: 100
  }
}, { timestamps: true });

// ✅ Pehle check karo if model already exists
const User = mongoose.models.User || mongoose.model('User', UserSchema);

export default User;