import express from 'express';
import LiveClass from '../models/LiveClass.js';
import Course from '../models/Course.js';
import User from '../models/User.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// ✅ CREATE LIVE CLASS (Teacher only)
router.post('/create', authMiddleware, async (req, res) => {
  try {
    // Check if user is teacher
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can create live classes ❌'
      });
    }

    const {
      title,
      description,
      topic,
      scheduledDate,
      duration,
      courseId,
      maxParticipants,
      isFree,
      price
    } = req.body;

    // Validation
    if (!title || !description || !topic || !scheduledDate || !courseId) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, topic, scheduled date and course are required ❌'
      });
    }

    // Check if course exists and belongs to teacher
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found ❌'
      });
    }

    if (course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only create live classes for your own courses ❌'
      });
    }

    // Create live class
    const liveClass = new LiveClass({
      title,
      description,
      topic,
      scheduledDate: new Date(scheduledDate),
      duration: duration || 60,
      teacher: req.user._id,
      course: courseId,
      maxParticipants: maxParticipants || 100,
      isFree: isFree !== undefined ? isFree : true,
      price: price || 0
    });

    // Generate meeting URL
    liveClass.generateMeetingUrl();

    const savedClass = await liveClass.save();

    // Populate teacher info
    await savedClass.populate('teacher', 'name email profilePhoto');

    res.status(201).json({
      success: true,
      message: 'Live class created successfully! 🎉',
      liveClass: savedClass
    });

  } catch (error) {
    console.error('❌ Live class creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating live class ❌',
      error: error.message
    });
  }
});

// ✅ GET TEACHER'S LIVE CLASSES
router.get('/teacher/my-classes', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can access this ❌'
      });
    }

    const { status, page = 1, limit = 10 } = req.query;
    
    let query = { teacher: req.user._id };
    if (status) {
      query.status = status;
    }

    const classes = await LiveClass.find(query)
      .populate('course', 'title thumbnail')
      .populate('enrolledStudents.student', 'name email profilePhoto')
      .sort({ scheduledDate: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await LiveClass.countDocuments(query);

    res.json({
      success: true,
      message: 'Live classes fetched successfully! ✅',
      liveClasses: classes,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    console.error('❌ Error fetching teacher classes:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching live classes ❌',
      error: error.message
    });
  }
});

// ✅ GET AVAILABLE LIVE CLASSES (For students)
router.get('/available', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    const currentDate = new Date();
    
    const classes = await LiveClass.find({
      status: { $in: ['scheduled', 'live'] },
      scheduledDate: { $gte: currentDate }
    })
    .populate('teacher', 'name email profilePhoto bio')
    .populate('course', 'title category thumbnail')
    .sort({ scheduledDate: 1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const total = await LiveClass.countDocuments({
      status: { $in: ['scheduled', 'live'] },
      scheduledDate: { $gte: currentDate }
    });

    res.json({
      success: true,
      message: 'Available live classes fetched successfully! ✅',
      liveClasses: classes,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    console.error('❌ Error fetching available classes:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching live classes ❌',
      error: error.message
    });
  }
});

// ✅ ENROLL IN LIVE CLASS (Student)
router.post('/:classId/enroll', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can enroll in live classes ❌'
      });
    }

    const liveClass = await LiveClass.findById(req.params.classId)
      .populate('course', 'title');

    if (!liveClass) {
      return res.status(404).json({
        success: false,
        message: 'Live class not found ❌'
      });
    }

    // Check if class is already completed or cancelled
    if (liveClass.status === 'completed' || liveClass.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot enroll in completed or cancelled class ❌'
      });
    }

    // Check if student is already enrolled in the course
    const courseEnrollment = await Course.findOne({
      _id: liveClass.course._id,
      'students.student': req.user._id
    });

    if (!courseEnrollment && !liveClass.isFree) {
      return res.status(400).json({
        success: false,
        message: 'You need to enroll in the course first ❌'
      });
    }

    // Enroll student
    const enrollmentSuccess = liveClass.enrollStudent(req.user._id);
    
    if (!enrollmentSuccess) {
      return res.status(400).json({
        success: false,
        message: 'Already enrolled or class is full ❌'
      });
    }

    await liveClass.save();

    res.json({
      success: true,
      message: 'Successfully enrolled in live class! ✅',
      liveClass: {
        _id: liveClass._id,
        title: liveClass.title,
        scheduledDate: liveClass.scheduledDate,
        meetingUrl: liveClass.meetingUrl
      }
    });

  } catch (error) {
    console.error('❌ Enrollment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error enrolling in live class ❌',
      error: error.message
    });
  }
});

// ✅ START LIVE CLASS (Teacher)
router.patch('/:classId/start', authMiddleware, async (req, res) => {
  try {
    const liveClass = await LiveClass.findById(req.params.classId);

    if (!liveClass) {
      return res.status(404).json({
        success: false,
        message: 'Live class not found ❌'
      });
    }

    // Check if user is the teacher
    if (liveClass.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the class teacher can start the class ❌'
      });
    }

    liveClass.status = 'live';
    liveClass.startTime = new Date();
    
    await liveClass.save();

    res.json({
      success: true,
      message: 'Live class started! 🎉',
      liveClass: liveClass
    });

  } catch (error) {
    console.error('❌ Error starting live class:', error);
    res.status(500).json({
      success: false,
      message: 'Error starting live class ❌',
      error: error.message
    });
  }
});

// ✅ END LIVE CLASS (Teacher)
router.patch('/:classId/end', authMiddleware, async (req, res) => {
  try {
    const liveClass = await LiveClass.findById(req.params.classId);

    if (!liveClass) {
      return res.status(404).json({
        success: false,
        message: 'Live class not found ❌'
      });
    }

    if (liveClass.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the class teacher can end the class ❌'
      });
    }

    liveClass.status = 'completed';
    liveClass.endTime = new Date();
    
    await liveClass.save();

    res.json({
      success: true,
      message: 'Live class ended successfully! ✅',
      liveClass: liveClass
    });

  } catch (error) {
    console.error('❌ Error ending live class:', error);
    res.status(500).json({
      success: false,
      message: 'Error ending live class ❌',
      error: error.message
    });
  }
});

// ✅ GET LIVE CLASS DETAILS
router.get('/:classId', authMiddleware, async (req, res) => {
  try {
    const liveClass = await LiveClass.findById(req.params.classId)
      .populate('teacher', 'name email profilePhoto bio')
      .populate('course', 'title description thumbnail category')
      .populate('enrolledStudents.student', 'name email profilePhoto');

    if (!liveClass) {
      return res.status(404).json({
        success: false,
        message: 'Live class not found ❌'
      });
    }

    // Check if user has access
    const isTeacher = liveClass.teacher._id.toString() === req.user._id.toString();
    const isEnrolled = liveClass.enrolledStudents.some(
      e => e.student._id.toString() === req.user._id.toString()
    );

    if (!isTeacher && !isEnrolled && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied ❌'
      });
    }

    res.json({
      success: true,
      message: 'Live class details fetched successfully! ✅',
      liveClass: liveClass,
      canJoin: liveClass.canJoin,
      isTeacher: isTeacher,
      isEnrolled: isEnrolled
    });

  } catch (error) {
    console.error('❌ Error fetching live class:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching live class details ❌',
      error: error.message
    });
  }
});

// ✅ GET STUDENT'S ENROLLED LIVE CLASSES
router.get('/student/my-classes', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can access this ❌'
      });
    }

    const classes = await LiveClass.find({
      'enrolledStudents.student': req.user._id
    })
    .populate('teacher', 'name email profilePhoto')
    .populate('course', 'title thumbnail')
    .sort({ scheduledDate: 1 });

    res.json({
      success: true,
      message: 'Enrolled live classes fetched successfully! ✅',
      liveClasses: classes,
      total: classes.length
    });

  } catch (error) {
    console.error('❌ Error fetching student classes:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching enrolled classes ❌',
      error: error.message
    });
  }
});

export default router;