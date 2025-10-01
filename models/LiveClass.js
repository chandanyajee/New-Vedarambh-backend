import mongoose from 'mongoose';

const LiveClassSchema = new mongoose.Schema({
  // Class basic info
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  topic: {
    type: String,
    required: true
  },

  // Scheduling
  scheduledDate: {
    type: Date,
    required: true
  },
  duration: {
    type: Number, // in minutes
    required: true,
    default: 60
  },
  timezone: {
    type: String,
    default: 'Asia/Kolkata'
  },

  // Meeting details
  meetingPlatform: {
    type: String,
    enum: ['zoom', 'google_meet', 'jitsi', 'custom'],
    default: 'jitsi'
  },
  meetingUrl: {
    type: String
  },
  meetingId: {
    type: String
  },
  meetingPassword: {
    type: String
  },

  // Relationships
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },

  // Participants
  enrolledStudents: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    },
    attended: {
      type: Boolean,
      default: false
    },
    joinTime: {
      type: Date
    },
    leaveTime: {
      type: Date
    }
  }],
  maxParticipants: {
    type: Number,
    default: 100
  },

  // Class status
  status: {
    type: String,
    enum: ['scheduled', 'live', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  startTime: {
    type: Date // Actual start time
  },
  endTime: {
    type: Date // Actual end time
  },

  // Recording
  recordingUrl: {
    type: String
  },
  recordingAvailable: {
    type: Boolean,
    default: false
  },

  // Class materials
  materials: [{
    title: String,
    fileUrl: String,
    description: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Chat and interactions
  chatEnabled: {
    type: Boolean,
    default: true
  },
  qnaEnabled: {
    type: Boolean,
    default: true
  },

  // Notifications
  remindersSent: [{
    type: String,
    enum: ['24_hours', '1_hour', '15_minutes']
  }],

  // Pricing
  isFree: {
    type: Boolean,
    default: true
  },
  price: {
    type: Number,
    default: 0
  }

}, { timestamps: true });

// Index for better query performance
LiveClassSchema.index({ scheduledDate: 1 });
LiveClassSchema.index({ teacher: 1, scheduledDate: 1 });
LiveClassSchema.index({ course: 1, status: 1 });

// Virtual for checking if class is starting soon
LiveClassSchema.virtual('isStartingSoon').get(function() {
  const now = new Date();
  const timeUntilClass = this.scheduledDate - now;
  return timeUntilClass > 0 && timeUntilClass <= 15 * 60 * 1000; // 15 minutes
});

// Virtual for checking if class can be joined
LiveClassSchema.virtual('canJoin').get(function() {
  const now = new Date();
  const timeUntilClass = this.scheduledDate - now;
  return timeUntilClass <= 10 * 60 * 1000 && timeUntilClass > -this.duration * 60 * 1000; // 10 minutes before to duration after
});

// Method to generate meeting URL (for Jitsi)
LiveClassSchema.methods.generateMeetingUrl = function() {
  if (this.meetingPlatform === 'jitsi') {
    const baseUrl = process.env.JITSI_BASE_URL || 'https://meet.jit.si';
    const meetingId = `VedArambh-${this._id}-${Date.now()}`;
    this.meetingId = meetingId;
    this.meetingUrl = `${baseUrl}/${meetingId}`;
  }
  // Add other platforms as needed
};

// Method to add student to class
LiveClassSchema.methods.enrollStudent = function(studentId) {
  const alreadyEnrolled = this.enrolledStudents.some(
    enrollment => enrollment.student.toString() === studentId.toString()
  );
  
  if (!alreadyEnrolled && this.enrolledStudents.length < this.maxParticipants) {
    this.enrolledStudents.push({
      student: studentId,
      enrolledAt: new Date()
    });
    return true;
  }
  return false;
};

// Method to mark attendance
LiveClassSchema.methods.markAttendance = function(studentId) {
  const enrollment = this.enrolledStudents.find(
    e => e.student.toString() === studentId.toString()
  );
  
  if (enrollment) {
    enrollment.attended = true;
    enrollment.joinTime = new Date();
    return true;
  }
  return false;
};

const LiveClass = mongoose.model('LiveClass', LiveClassSchema);
export default LiveClass;