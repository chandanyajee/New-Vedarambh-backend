import mongoose from 'mongoose';

const CourseSchema = new mongoose.Schema({
  // COURSE BASIC INFO
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    maxlength: 1000
  },
  category: {
    type: String,
    required: true,
    enum: ['vedas', 'upanishads', 'geeta', 'sanskrit', 'history', 'yoga', 'culture', 'other']
  },
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  },
  language: {
    type: String,
    enum: ['hindi', 'english', 'sanskrit'],
    default: 'hindi'
  },

  // COURSE CONTENT
  thumbnail: {
    type: String, // Image URL
    default: ''
  },
  videos: [{
    title: String,
    videoUrl: String, // YouTube URL ya uploaded video
    duration: Number, // Minutes
    description: String,
    order: Number // Sequence maintain karne ke liye
  }],
  pdfs: [{
    title: String,
    pdfUrl: String, // PDF file URL
    description: String
  }],
  quizzes: [{
    title: String,
    questions: [{
      question: String,
      options: [String],
      correctAnswer: Number, // Option index (0, 1, 2, 3)
      explanation: String
    }],
    passingScore: { type: Number, default: 70 }
  }],


  // ✅ QUIZZES REFERENCE (Important Fix)
  quizzes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz'  // Quiz model se reference
  }],
  // COURSE METADATA
  price: {
    type: Number,
    default: 0 // 0 = Free course
  },
  isPublished: {
    type: Boolean,
    default: false
  },
  estimatedDuration: { // Total course duration (hours)
    type: Number,
    default: 0
  },

  // RELATIONSHIPS
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  students: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    },
    progress: { // Percentage completion
      type: Number,
      default: 0
    },
    completed: {
      type: Boolean,
      default: false
    }
  }],

  // RATINGS & REVIEWS
  ratings: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rating: { type: Number, min: 1, max: 5 },
    review: String,
    createdAt: { type: Date, default: Date.now }
  }],
  averageRating: {
    type: Number,
    default: 0
  }

}, { timestamps: true });

// Average rating calculate karne ke liye middleware
CourseSchema.pre('save', function(next) {
  if (this.ratings.length > 0) {
    const total = this.ratings.reduce((sum, rating) => sum + rating.rating, 0);
    this.averageRating = total / this.ratings.length;
  }
  next();
});

const Course = mongoose.model('Course', CourseSchema);
export default Course;