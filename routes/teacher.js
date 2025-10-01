import express from 'express';
import Course from '../models/Course.js';
import User from '../models/User.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// ✅ TEACHER KE SAARE COURSES
// ✅ GET TEACHER KE SAARE COURSES - FIXED VERSION
router.get('/my-courses', authMiddleware, async (req, res) => {
  try {
    console.log('🔧 Teacher courses endpoint hit');
    
    // Check karo kya user teacher hai
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can access this ❌'
      });
    }

    console.log('🔍 Finding courses for teacher:', req.user._id);
    
    const courses = await Course.find({ teacher: req.user._id })
      .populate('students.student', 'name email profilePhoto')
      .select('title description thumbnail category difficulty students videos isPublished createdAt');

    console.log('📚 Found courses:', courses.length);

    // ✅ SAFE DATA ENRICHMENT
    const enrichedCourses = courses.map(course => {
      // Ensure students array exists
      const students = course.students || [];
      
      return {
        _id: course._id,
        title: course.title || 'Untitled Course',
        description: course.description || '',
        thumbnail: course.thumbnail || '',
        category: course.category || 'other',
        difficulty: course.difficulty || 'beginner',
        isPublished: course.isPublished || false,
        createdAt: course.createdAt,
        totalStudents: students.length,
        totalVideos: course.videos?.length || 0,
        totalQuizzes: course.quizzes?.length || 0,
        averageRating: course.averageRating || 0,
        students: students.map(s => ({
          name: s.student?.name || 'Unknown Student',
          email: s.student?.email || '',
          profilePhoto: s.student?.profilePhoto || '',
          progress: s.progress || 0,
          enrolledAt: s.enrolledAt
        }))
      };
    });

    res.json({
      success: true,
      message: 'Teacher courses fetched successfully! ✅',
      courses: enrichedCourses,
      total: enrichedCourses.length
    });

  } catch (error) {
    console.error('❌ ERROR in teacher courses:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching teacher courses ❌',
      error: error.message
    });
  }
});




// ✅ COURSE ANALYTICS
router.get('/analytics/:courseId', authMiddleware, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
      .populate('students.student', 'name email');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found ❌'
      });
    }

    // Check karo kya ye course is teacher ka hai
    if (course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. This is not your course ❌'
      });
    }

    // Analytics data calculate karo
    const totalStudents = course.students.length;
    const completedStudents = course.students.filter(s => s.completed).length;
    const averageProgress = totalStudents > 0 
      ? course.students.reduce((sum, s) => sum + s.progress, 0) / totalStudents 
      : 0;

    const progressDistribution = {
      '0-25%': course.students.filter(s => s.progress <= 25).length,
      '26-50%': course.students.filter(s => s.progress > 25 && s.progress <= 50).length,
      '51-75%': course.students.filter(s => s.progress > 50 && s.progress <= 75).length,
      '76-99%': course.students.filter(s => s.progress > 75 && s.progress < 100).length,
      '100%': completedStudents
    };

    res.json({
      success: true,
      message: 'Course analytics fetched successfully! ✅',
      analytics: {
        totalStudents,
        completedStudents,
        completionRate: totalStudents > 0 ? (completedStudents / totalStudents) * 100 : 0,
        averageProgress: Math.round(averageProgress),
        progressDistribution,
        totalVideos: course.videos.length,
        totalQuizzes: course.quizzes.length
      },
      recentStudents: course.students
        .sort((a, b) => new Date(b.enrolledAt) - new Date(a.enrolledAt))
        .slice(0, 5)
        .map(s => ({
          name: s.student.name,
          email: s.student.email,
          progress: s.progress,
          enrolledAt: s.enrolledAt
        }))
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching course analytics ❌',
      error: error.message
    });
  }
});

// ✅ PUBLISH/UNPUBLISH COURSE
router.patch('/course/:courseId/publish', authMiddleware, async (req, res) => {
  try {
    const { isPublished } = req.body;

    const course = await Course.findById(req.params.courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found ❌'
      });
    }

    // Check ownership
    if (course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. This is not your course ❌'
      });
    }

    course.isPublished = isPublished;
    await course.save();

    res.json({
      success: true,
      message: `Course ${isPublished ? 'published' : 'unpublished'} successfully! ✅`,
      course: {
        _id: course._id,
        title: course.title,
        isPublished: course.isPublished
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating course status ❌',
      error: error.message
    });
  }
});

export default router;