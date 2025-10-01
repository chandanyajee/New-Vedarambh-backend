import express from 'express';
import Course from '../models/Course.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// ✅ GET STUDENT'S ENROLLED COURSES
router.get('/my-courses', authMiddleware, async (req, res) => {
  try {
    // Check if user is student
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can access this feature ❌'
      });
    }

    const courses = await Course.find({
      'students.student': req.user._id
    })
    .populate('teacher', 'name email profilePhoto')
    .select('title description thumbnail category difficulty students videos')
    .sort({ 'students.enrolledAt': -1 });

    // Format student-specific data
    const studentCourses = courses.map(course => {
      const studentData = course.students.find(
        s => s.student.toString() === req.user._id.toString()
      );
      
      return {
        _id: course._id,
        title: course.title,
        description: course.description,
        thumbnail: course.thumbnail,
        category: course.category,
        difficulty: course.difficulty,
        teacher: course.teacher,
        totalVideos: course.videos.length,
        progress: studentData?.progress || 0,
        completed: studentData?.completed || false,
        enrolledAt: studentData?.enrolledAt,
        lastAccessed: studentData?.updatedAt
      };
    });

    res.json({
      success: true,
      message: 'Enrolled courses fetched successfully! ✅',
      courses: studentCourses,
      total: studentCourses.length
    });

  } catch (error) {
    console.error('❌ Error fetching enrolled courses:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching enrolled courses ❌',
      error: error.message
    });
  }
});

// ✅ STUDENT COURSE ENROLLMENT - FIXED VERSION
router.post('/enroll/:courseId', authMiddleware, async (req, res) => {
  try {
    console.log('🔧 Enrollment endpoint hit');
    console.log('Course ID:', req.params.courseId);
    console.log('User ID:', req.user._id);

    // Check karo kya user student hai
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can enroll in courses ❌'
      });
    }

    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found ❌'
      });
    }

    // Check kya course published hai
    if (!course.isPublished) {
      return res.status(400).json({
        success: false,
        message: 'Course is not available for enrollment ❌'
      });
    }

    // ✅ SAFE STUDENTS ARRAY CHECK
    if (!course.students) {
      course.students = [];
    }

    // Check kya student already enrolled hai
    const alreadyEnrolled = course.students.find(
      student => student.student && student.student.toString() === req.user._id.toString()
    );

    if (alreadyEnrolled) {
      return res.status(400).json({
        success: false,
        message: 'You are already enrolled in this course ❌'
      });
    }

    // ✅ SAFE ENROLLMENT
    course.students.push({
      student: req.user._id,
      enrolledAt: new Date(),
      progress: 0,
      completed: false
    });

    await course.save();

    console.log('✅ Enrollment successful');

    res.json({
      success: true,
      message: 'Successfully enrolled in course! ✅',
      enrollment: {
        courseId: course._id,
        courseTitle: course.title,
        enrolledAt: new Date(),
        progress: 0
      }
    });

  } catch (error) {
    console.error('❌ ERROR in enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Error enrolling in course ❌',
      error: error.message
    });
  }
});



// ✅ GET COURSE DETAILS WITH PROGRESS
router.get('/course/:courseId', authMiddleware, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
      .populate('teacher', 'name email profilePhoto bio')
      .populate('quizzes') // ✅ QUIZZES POPULATE KARENGE
      .select('-students'); // Hide other students' data

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found ❌'
      });
    }



    




    // Check if student is enrolled
    const isEnrolled = await Course.findOne({
      _id: req.params.courseId,
      'students.student': req.user._id
    });

    if (!isEnrolled) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course ❌'
      });
    }

    // ✅ SAFE QUIZZES DATA
    const safeQuizzes = (course.quizzes || []).map(quiz => ({
      _id: quiz._id,
      title: quiz.title || 'Untitled Quiz',
      description: quiz.description || '',
      timeLimit: quiz.timeLimit || 30,
      passingScore: quiz.passingScore || 70,
      questions: quiz.questions || [],
      isPublished: quiz.isPublished || false
    }));

    // Get student's progress data
    const enrollmentData = await Course.findOne(
      {
        _id: req.params.courseId,
        'students.student': req.user._id
      },
      { 'students.$': 1 }
    );

    const studentProgress = enrollmentData?.students[0];

    res.json({
      success: true,
      message: 'Course details fetched successfully! ✅',
      course: {
        _id: course._id,
        title: course.title,
        description: course.description,
        thumbnail: course.thumbnail,
        category: course.category,
        difficulty: course.difficulty,
        language: course.language,
        teacher: course.teacher,
        videos: course.videos,
        pdfs: course.pdfs,
        quizzes: course.quizzes,
        quizzes: safeQuizzes, // ✅ UPDATED QUIZZES
        totalVideos: course.videos.length,
        // totalQuizzes: course.quizzes.length
        totalQuizzes: safeQuizzes.length 
      },
      progress: {
        progressPercentage: studentProgress?.progress || 0,
        completed: studentProgress?.completed || false,
        enrolledAt: studentProgress?.enrolledAt,
        lastAccessed: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Error fetching course details:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching course details ❌',
      error: error.message
    });
  }
});

// ✅ UPDATE LEARNING PROGRESS
router.post('/progress/:courseId', authMiddleware, async (req, res) => {
  try {
    const { videoIndex, completed, quizScore } = req.body;

    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found ❌'
      });
    }

    // Find and update student progress
    const studentIndex = course.students.findIndex(
      enrollment => enrollment.student.toString() === req.user._id.toString()
    );

    if (studentIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'You are not enrolled in this course ❌'
      });
    }

    let progressPercentage = course.students[studentIndex].progress;

    // Update progress based on video completion
    if (completed && videoIndex !== undefined) {
      const totalVideos = course.videos.length;
      const newProgress = Math.round(((videoIndex + 1) / totalVideos) * 100);
      progressPercentage = Math.max(progressPercentage, newProgress);
    }

    // Update quiz progress
    if (quizScore !== undefined) {
      // You can add quiz completion logic here
      progressPercentage = Math.max(progressPercentage, progressPercentage + 10); // Example
    }

    course.students[studentIndex].progress = progressPercentage;
    course.students[studentIndex].updatedAt = new Date();

    // Check if course is completed
    if (progressPercentage === 100) {
      course.students[studentIndex].completed = true;
      course.students[studentIndex].completedAt = new Date();
    }

    await course.save();

    res.json({
      success: true,
      message: 'Progress updated successfully! ✅',
      progress: {
        progressPercentage: progressPercentage,
        completed: course.students[studentIndex].completed,
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Error updating progress:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating progress ❌',
      error: error.message
    });
  }
});

// ✅ GET STUDENT DASHBOARD STATS
router.get('/dashboard-stats', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can access this feature ❌'
      });
    }

    const enrolledCourses = await Course.find({
      'students.student': req.user._id
    });

    const stats = {
      totalEnrolled: enrolledCourses.length,
      completedCourses: enrolledCourses.filter(course => 
        course.students.find(s => 
          s.student.toString() === req.user._id.toString() && s.completed
        )
      ).length,
      inProgressCourses: enrolledCourses.filter(course => 
        course.students.find(s => 
          s.student.toString() === req.user._id.toString() && !s.completed
        )
      ).length,
      totalVideosWatched: enrolledCourses.reduce((total, course) => {
        const studentData = course.students.find(s => 
          s.student.toString() === req.user._id.toString()
        );
        return total + (studentData?.progress || 0) * course.videos.length / 100;
      }, 0),
      averageProgress: enrolledCourses.length > 0 ? 
        enrolledCourses.reduce((total, course) => {
          const studentData = course.students.find(s => 
            s.student.toString() === req.user._id.toString()
          );
          return total + (studentData?.progress || 0);
        }, 0) / enrolledCourses.length : 0
    };

    res.json({
      success: true,
      message: 'Dashboard stats fetched successfully! ✅',
      stats: stats
    });

  } catch (error) {
    console.error('❌ Error fetching dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard stats ❌',
      error: error.message
    });
  }
});

export default router;