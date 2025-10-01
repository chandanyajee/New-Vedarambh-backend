import express from 'express';
import Certificate from '../models/Certificate.js';
import Course from '../models/Course.js';
import User from '../models/User.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// ✅ GENERATE CERTIFICATE (When student completes course)
router.post('/generate', authMiddleware, async (req, res) => {
  try {
    const { courseId } = req.body;
    const studentId = req.user._id;

    // Check if user is student
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can generate certificates ❌'
      });
    }

    // Check if course exists and student is enrolled
    const course = await Course.findById(courseId)
      .populate('teacher', 'name');
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found ❌'
      });
    }

    // Check if student is enrolled and completed the course
    const studentEnrollment = course.students.find(
      s => s.student.toString() === studentId.toString()
    );

    if (!studentEnrollment) {
      return res.status(400).json({
        success: false,
        message: 'You are not enrolled in this course ❌'
      });
    }

    if (!studentEnrollment.completed) {
      return res.status(400).json({
        success: false,
        message: 'Course not completed yet ❌'
      });
    }

    // Check if certificate already exists
    const existingCertificate = await Certificate.findOne({
      student: studentId,
      course: courseId
    });

    if (existingCertificate) {
      return res.status(400).json({
        success: false,
        message: 'Certificate already generated for this course ❌'
      });
    }

    // Calculate grade based on progress/performance
    const finalScore = studentEnrollment.progress;
    const grade = calculateGrade(finalScore);

    // Create certificate
    const certificate = new Certificate({
      student: studentId,
      course: courseId,
      teacher: course.teacher._id,
      finalScore: finalScore,
      grade: grade,
      studentName: req.user.name,
      courseName: course.title,
      teacherName: course.teacher.name,
      duration: `${course.videos.length} lessons`,
      template: 'classic'
    });

    // Generate QR code URL
    certificate.qrCodeUrl = certificate.generateQRCode();

    const savedCertificate = await certificate.save();

    res.status(201).json({
      success: true,
      message: 'Certificate generated successfully! 🎉',
      certificate: savedCertificate
    });

  } catch (error) {
    console.error('❌ Certificate generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating certificate ❌',
      error: error.message
    });
  }
});

// ✅ GET STUDENT'S CERTIFICATES
router.get('/my-certificates', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can access certificates ❌'
      });
    }

    const certificates = await Certificate.find({ student: req.user._id })
      .populate('course', 'title category thumbnail')
      .populate('teacher', 'name')
      .sort({ issueDate: -1 });

    res.json({
      success: true,
      message: 'Certificates fetched successfully! ✅',
      certificates: certificates,
      total: certificates.length
    });

  } catch (error) {
    console.error('❌ Error fetching certificates:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching certificates ❌',
      error: error.message
    });
  }
});

// ✅ VERIFY CERTIFICATE (Public route)
router.get('/verify/:verificationCode', async (req, res) => {
  try {
    const certificate = await Certificate.findOne({
      verificationCode: req.params.verificationCode
    })
    .populate('student', 'name email')
    .populate('course', 'title description')
    .populate('teacher', 'name');

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found ❌',
        valid: false
      });
    }

    // Check if certificate is valid
    const isValid = certificate.status === 'active' && 
                   (!certificate.expiryDate || new Date() < certificate.expiryDate);

    res.json({
      success: true,
      valid: isValid,
      certificate: {
        certificateId: certificate.certificateId,
        studentName: certificate.studentName,
        courseName: certificate.courseName,
        teacherName: certificate.teacherName,
        issueDate: certificate.issueDate,
        grade: certificate.grade,
        finalScore: certificate.finalScore,
        status: certificate.status,
        expiryDate: certificate.expiryDate
      },
      verification: {
        verifiedAt: new Date(),
        verificationCode: certificate.verificationCode
      }
    });

  } catch (error) {
    console.error('❌ Certificate verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying certificate ❌',
      error: error.message
    });
  }
});

// ✅ GET CERTIFICATE BY ID (For downloading)
router.get('/:certificateId', authMiddleware, async (req, res) => {
  try {
    const certificate = await Certificate.findOne({
      certificateId: req.params.certificateId
    })
    .populate('student', 'name email')
    .populate('course', 'title description category')
    .populate('teacher', 'name email profilePhoto');

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found ❌'
      });
    }

    // Check if user has permission to view this certificate
    if (req.user.role !== 'admin' && 
        certificate.student._id.toString() !== req.user._id.toString() &&
        certificate.teacher._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied ❌'
      });
    }

    res.json({
      success: true,
      message: 'Certificate fetched successfully! ✅',
      certificate: certificate
    });

  } catch (error) {
    console.error('❌ Error fetching certificate:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching certificate ❌',
      error: error.message
    });
  }
});

// ✅ DOWNLOAD CERTIFICATE (Generate PDF)
router.get('/:certificateId/download', authMiddleware, async (req, res) => {
  try {
    const certificate = await Certificate.findOne({
      certificateId: req.params.certificateId
    })
    .populate('student', 'name email')
    .populate('course', 'title description')
    .populate('teacher', 'name');

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found ❌'
      });
    }

    // Check permission
    if (certificate.student._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied ❌'
      });
    }

    // For now, return certificate data
    // Later we'll integrate with PDF generation library
    res.json({
      success: true,
      message: 'Certificate download ready! ✅',
      certificate: certificate,
      downloadUrl: `/api/certificates/${certificate.certificateId}/pdf` // Will implement PDF generation
    });

  } catch (error) {
    console.error('❌ Certificate download error:', error);
    res.status(500).json({
      success: false,
      message: 'Error downloading certificate ❌',
      error: error.message
    });
  }
});

// Helper function to calculate grade
function calculateGrade(score) {
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 85) return 'B+';
  if (score >= 80) return 'B';
  if (score >= 75) return 'C+';
  if (score >= 70) return 'C';
  return 'D';
}

export default router;