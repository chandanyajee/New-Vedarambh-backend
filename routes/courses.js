import express from 'express';
import Course from '../models/Course.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// ✅ GET ALL COURSES (Public route)
router.get('/', async (req, res) => {
  try {
    const courses = await Course.find({ isPublished: true })
      .populate('teacher', 'name email profilePhoto')
      .select('-videos -pdfs -quizzes'); // Content hata ke

    res.json({
      success: true,
      message: 'Courses fetched successfully! ✅',
      courses: courses,
      total: courses.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching courses ❌',
      error: error.message
    });
  }
});

// ✅ GET SINGLE COURSE (Public route)
router.get('/:courseId', async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
      .populate('teacher', 'name email profilePhoto bio')
      .populate('students.student', 'name email');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found ❌'
      });
    }

    res.json({
      success: true,
      message: 'Course fetched successfully! ✅',
      course: course
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching course ❌',
      error: error.message
    });
  }
});

// ✅ CREATE COURSE (Teacher only)
router.post('/create', authMiddleware, async (req, res) => {
  try {
    // Check karo kya user teacher hai
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can create courses ❌'
      });
    }

    const { title, description, category, difficulty, language, price } = req.body;

    // Validation
    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, description and category are required ❌'
      });
    }

    // Naya course create karo
    const newCourse = new Course({
      title,
      description,
      category,
      difficulty,
      language,
      price: price || 0,
      teacher: req.user._id
    });

    const savedCourse = await newCourse.save();

    res.status(201).json({
      success: true,
      message: 'Course created successfully! ✅',
      course: savedCourse
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating course ❌',
      error: error.message
    });
  }
});

// ✅ ADD VIDEO TO COURSE (Teacher only)
router.post('/:courseId/videos', authMiddleware, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found ❌'
      });
    }

    // Check karo kya user course ka teacher hai
    if (course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only course teacher can add videos ❌'
      });
    }

    const { title, videoUrl, duration, description } = req.body;

    if (!title || !videoUrl) {
      return res.status(400).json({
        success: false,
        message: 'Title and video URL are required ❌'
      });
    }

    // Naya video add karo
    const newVideo = {
      title,
      videoUrl,
      duration: duration || 0,
      description: description || '',
      order: course.videos.length + 1
    };

    course.videos.push(newVideo);
    await course.save();

    res.json({
      success: true,
      message: 'Video added successfully! ✅',
      course: course
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding video ❌',
      error: error.message
    });
  }
});


// routes/courses.js mein add karenge
router.post('/:courseId/enroll', authMiddleware, async (req, res) => {
  try {
    // Student course mein enroll hone ka logic
  } catch (error) {
    // Error handling
  }
});

router.post('/:courseId/progress', authMiddleware, async (req, res) => {
  try {
    // Video complete hone par progress update
  } catch (error) {
    // Error handling
  }
});

export default router;