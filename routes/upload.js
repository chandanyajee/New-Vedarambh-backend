import express from 'express';
import { uploadThumbnail, uploadVideo, uploadPDF } from '../middleware/upload.js';
import cloudinary from '../config/cloudinary.js';
import authMiddleware from '../middleware/auth.js';
import Course from '../models/Course.js';

const router = express.Router();

// ✅ TEST CLOUDINARY CONNECTION
router.get('/test', async (req, res) => {
  try {
    // Simple test - cloudinary configuration check
    const result = await cloudinary.uploader.upload(
      'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzIxOTZGMiIvPjx0ZXh0IHg9IjUwIiB5PSI1MCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEwIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPlRlc3Q8L3RleHQ+PC9zdmc+',
      {
        folder: 'vedarambh/test',
        resource_type: 'image'
      }
    );

    res.json({
      success: true,
      message: 'Cloudinary connection successful! ✅',
      cloudName: cloudinary.config().cloud_name,
      uploadUrl: result.secure_url
    });
  } catch (error) {
    console.error('Cloudinary test error:', error);
    res.status(500).json({
      success: false,
      message: 'Cloudinary connection failed ❌',
      error: error.message,
      config: {
        cloudName: cloudinary.config().cloud_name,
        apiKey: cloudinary.config().api_key ? 'Set' : 'Not set'
      }
    });
  }
});

// ✅ UPLOAD COURSE THUMBNAIL (SIMPLIFIED)
router.post('/thumbnail', authMiddleware, uploadThumbnail, async (req, res) => {
  try {
    // Check if user is teacher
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

    console.log('Uploading thumbnail to Cloudinary...');

    // Convert buffer to base64 for simpler upload
    const base64Image = req.file.buffer.toString('base64');
    const dataURI = `data:${req.file.mimetype};base64,${base64Image}`;

    // Cloudinary upload with simpler options
    const result = await cloudinary.uploader.upload(dataURI, {
      folder: 'vedarambh/thumbnails',
      resource_type: 'image',
      quality: 'auto',
      format: 'webp'
    });

    console.log('Thumbnail upload successful:', result.secure_url);

    res.json({
      success: true,
      message: 'Thumbnail uploaded successfully! ✅',
      imageUrl: result.secure_url,
      publicId: result.public_id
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

// ✅ UPLOAD COURSE VIDEO (SIMPLIFIED - YouTube URLs use karenge)
router.post('/video/:courseId', authMiddleware, uploadVideo, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, duration, videoUrl } = req.body;

    // Check if user is teacher
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can add videos ❌'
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
        message: 'You can only add videos to your own courses ❌'
      });
    }

    // YouTube URL validation
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.?be)\/.+$/;
    if (videoUrl && !youtubeRegex.test(videoUrl)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid YouTube URL ❌'
      });
    }

    // Course mein video add karo (YouTube embed use karenge)
    const newVideo = {
      title: title || 'Untitled Video',
      videoUrl: videoUrl || '',
      duration: duration || 0,
      description: description || '',
      order: course.videos.length + 1,
      isYouTube: !!videoUrl
    };

    course.videos.push(newVideo);
    await course.save();

    res.json({
      success: true,
      message: 'Video added successfully! ✅',
      video: newVideo,
      course: {
        _id: course._id,
        title: course.title,
        totalVideos: course.videos.length
      }
    });

  } catch (error) {
    console.error('Video add error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding video ❌',
      error: error.message
    });
  }
});

// ✅ UPLOAD COURSE PDF (SIMPLIFIED - Direct URL use karenge)
router.post('/pdf/:courseId', authMiddleware, uploadPDF, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, pdfUrl } = req.body;

    // Check if user is teacher
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can add PDFs ❌'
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
        message: 'You can only add PDFs to your own courses ❌'
      });
    }

    // Course mein PDF add karo (Direct URL use karenge)
    const newPDF = {
      title: title || 'Untitled PDF',
      pdfUrl: pdfUrl || '',
      description: description || ''
    };

    course.pdfs.push(newPDF);
    await course.save();

    res.json({
      success: true,
      message: 'PDF added successfully! ✅',
      pdf: newPDF,
      course: {
        _id: course._id,
        title: course.title,
        totalPDFs: course.pdfs.length
      }
    });

  } catch (error) {
    console.error('PDF add error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding PDF ❌',
      error: error.message
    });
  }
});

// ✅ ADD VIDEO VIA YOUTUBE URL (ALTERNATIVE METHOD)
router.post('/youtube-video/:courseId', authMiddleware, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, duration, youtubeUrl } = req.body;

    // Check if user is teacher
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