// routes/admin.js - Banayenge
// router.get('/users', authMiddleware, adminMiddleware, async (req, res) => {
//   // Admin sare users dekh sakta hai
// });

// router.patch('/courses/:courseId/approve', authMiddleware, adminMiddleware, async (req, res) => {
//   // Course publish approve karna
// });

import express from 'express';
import Course from '../models/Course.js';
import User from '../models/User.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// ✅ ADMIN MIDDLEWARE
const adminMiddleware = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin rights required ❌'
      });
    }
    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Admin authentication failed ❌',
      error: error.message
    });
  }
};

// ✅ GET ALL USERS (Admin only)
router.get('/users', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const users = await User.find()
      .select('-password') // Password hide karo
      .sort({ createdAt: -1 });

    const userStats = {
      total: users.length,
      students: users.filter(u => u.role === 'student').length,
      teachers: users.filter(u => u.role === 'teacher').length,
      admins: users.filter(u => u.role === 'admin').length
    };

    res.json({
      success: true,
      message: 'Users fetched successfully! ✅',
      users: users,
      stats: userStats
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching users ❌',
      error: error.message
    });
  }
});

// ✅ GET ALL COURSES FOR APPROVAL (Admin only)
router.get('/courses', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const courses = await Course.find()
      .populate('teacher', 'name email')
      .populate('students.student', 'name email')
      .sort({ createdAt: -1 });

    const courseStats = {
      total: courses.length,
      published: courses.filter(c => c.isPublished).length,
      unpublished: courses.filter(c => !c.isPublished).length,
      totalEnrollments: courses.reduce((sum, c) => sum + c.students.length, 0)
    };

    res.json({
      success: true,
      message: 'Courses fetched successfully! ✅',
      courses: courses,
      stats: courseStats
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching courses ❌',
      error: error.message
    });
  }
});

// ✅ APPROVE/REJECT COURSE (Admin only)
// ✅ APPROVE/REJECT COURSE (Admin only) - Ye route check karenge
router.patch('/courses/:courseId/approve', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    console.log('🔧 Course approval endpoint hit');
    console.log('Course ID:', req.params.courseId);
    console.log('Request body:', req.body);

    const { isPublished, adminNotes } = req.body;

    const course = await Course.findById(req.params.courseId)
      .populate('teacher', 'name email');

    if (!course) {
      console.log('❌ Course not found');
      return res.status(404).json({
        success: false,
        message: 'Course not found ❌'
      });
    }

    console.log('📝 Updating course status to:', isPublished);
    
    course.isPublished = isPublished;
    if (adminNotes) {
      course.adminNotes = adminNotes;
    }

    await course.save();
    console.log('✅ Course status updated successfully');

    res.json({
      success: true,
      message: `Course ${isPublished ? 'approved' : 'rejected'} successfully! ✅`,
      course: {
        _id: course._id,
        title: course.title,
        teacher: course.teacher,
        isPublished: course.isPublished,
        adminNotes: course.adminNotes
      }
    });

  } catch (error) {
    console.error('❌ Error updating course status:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating course status ❌',
      error: error.message
    });
  }
});

// ✅ PLATFORM ANALYTICS (Admin only)
router.get('/analytics', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalCourses = await Course.countDocuments();
    const totalEnrollments = await Course.aggregate([
      { $project: { enrollmentCount: { $size: "$students" } } },
      { $group: { _id: null, total: { $sum: "$enrollmentCount" } } }
    ]);

    const recentUsers = await User.find()
      .select('name email role createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    const recentCourses = await Course.find()
      .populate('teacher', 'name')
      .select('title teacher students isPublished createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      message: 'Platform analytics fetched successfully! ✅',
      analytics: {
        totalUsers,
        totalCourses,
        totalEnrollments: totalEnrollments[0]?.total || 0,
        activeCourses: await Course.countDocuments({ isPublished: true })
      },
      recentUsers,
      recentCourses
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching platform analytics ❌',
      error: error.message
    });
  }
});

export default router;