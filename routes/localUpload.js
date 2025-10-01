import express from 'express';
import { uploadThumbnail, uploadVideo, uploadPDF } from '../middleware/localUpload.js';
import authMiddleware from '../middleware/auth.js';

import Course from '../models/Course.js';
import path from 'path';

const router = express.Router();

// Serve static files
router.use('/files', express.static(path.join(process.cwd(), 'uploads')));

// ✅ UPLOAD COURSE THUMBNAIL (LOCAL)
router.post('/thumbnail', authMiddleware, uploadThumbnail, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can upload thumbnails ❌'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded ❌'
      });
    }

    console.log('✅ Thumbnail uploaded locally:', req.file.filename);

    // Local file URL
    const fileUrl = `/api/upload/files/${req.file.path.replace(/^uploads[\\/]/, '')}`;

    res.json({
      success: true,
      message: 'Thumbnail uploaded successfully! ✅',
      imageUrl: `http://localhost:5000${fileUrl}`,
      fileName: req.file.filename
    });

  } catch (error) {
    console.error('Thumbnail upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading thumbnail ❌',
      error: error.message
    });
  }
});

// ✅ UPLOAD COURSE VIDEO (LOCAL)
router.post('/video/:courseId', authMiddleware, uploadVideo, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, duration } = req.body;

    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can upload videos ❌'
      });
    }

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
        message: 'You can only upload videos to your own courses ❌'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No video file uploaded ❌'
      });
    }

    console.log('✅ Video uploaded locally:', req.file.filename);

    // Local file URL
    const fileUrl = `/api/upload/files/${req.file.path.replace(/^uploads[\\/]/, '')}`;

    // Course mein video add karo
    const newVideo = {
      title: title || 'Untitled Video',
      videoUrl: `http://localhost:5000${fileUrl}`,
      duration: duration || 0,
      description: description || '',
      order: course.videos.length + 1,
      fileName: req.file.filename
    };

    course.videos.push(newVideo);
    await course.save();

    res.json({
      success: true,
      message: 'Video uploaded successfully! ✅',
      video: newVideo,
      course: {
        _id: course._id,
        title: course.title,
        totalVideos: course.videos.length
      }
    });

  } catch (error) {
    console.error('Video upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading video ❌',
      error: error.message
    });
  }
});

// ✅ UPLOAD COURSE PDF (LOCAL)
router.post('/pdf/:courseId', authMiddleware, uploadPDF, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description } = req.body;

    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can upload PDFs ❌'
      });
    }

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
        message: 'You can only upload PDFs to your own courses ❌'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No PDF file uploaded ❌'
      });
    }

    console.log('✅ PDF uploaded locally:', req.file.filename);

    // Local file URL
    const fileUrl = `/api/upload/files/${req.file.path.replace(/^uploads[\\/]/, '')}`;

    // Course mein PDF add karo
    const newPDF = {
      title: title || 'Untitled PDF',
      pdfUrl: `http://localhost:5000${fileUrl}`,
      description: description || '',
      fileName: req.file.filename
    };

    course.pdfs.push(newPDF);
    await course.save();

    res.json({
      success: true,
      message: 'PDF uploaded successfully! ✅',
      pdf: newPDF,
      course: {
        _id: course._id,
        title: course.title,
        totalPDFs: course.pdfs.length
      }
    });

  } catch (error) {
    console.error('PDF upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading PDF ❌',
      error: error.message
    });
  }
});

// ✅ YOUTUBE VIDEO ADD (NO UPLOAD NEEDED)
router.post('/youtube-video/:courseId', authMiddleware, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, duration, youtubeUrl } = req.body;

    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can add videos ❌'
      });
    }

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
        message: 'You can only add videos to your own courses ❌'
      });
    }

    // YouTube URL to embed conversion
    const getYouTubeEmbedUrl = (url) => {
      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
      const match = url.match(regExp);
      
      if (match && match[2].length === 11) {
        return `https://www.youtube.com/embed/${match[2]}`;
      }
      return url;
    };

    const embedUrl = getYouTubeEmbedUrl(youtubeUrl);

    const newVideo = {
      title: title || 'YouTube Video',
      videoUrl: embedUrl,
      duration: duration || 0,
      description: description || '',
      order: course.videos.length + 1,
      isYouTube: true
    };

    course.videos.push(newVideo);
    await course.save();

    console.log('✅ YouTube video added:', title);

    res.json({
      success: true,
      message: 'YouTube video added successfully! ✅',
      video: newVideo
    });

  } catch (error) {
    console.error('YouTube video add error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding YouTube video ❌',
      error: error.message
    });
  }
});

export default router;