import express from 'express';
import cors from 'cors';
import connectToMongo from './config/db.js';
import authRoutes from './routes/auth.js';
import courseRoutes from './routes/courses.js';
import studentRoutes from './routes/student.js';
import teacherRoutes from './routes/teacher.js';
import adminRoutes from './routes/admin.js';
import quizRoutes from './routes/quizzes.js'; // ✅ Naya import
import certificateRoutes from './routes/certificates.js'; // ✅ Naya import
import liveClassRoutes from './routes/liveClasses.js'; // ✅ Naya import
import uploadRoutes from './routes/upload.js'; // ✅ Naya import
import localUploadRoutes from './routes/localUpload.js'; // ✅ Local upload use karenge


const app = express();
const PORT = process.env.PORT || 5000;

// ✅ CORS SETUP IMPROVE KARO
app.use(cors({
  origin: 'http://localhost:3000', // Frontend URL
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true })); // ✅ Ye bhi add karo

connectToMongo();

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/live-classes', liveClassRoutes); // ✅ Naya route
app.use('/api/upload', uploadRoutes); // ✅ Naya route
app.use('/api/upload', localUploadRoutes); // ✅ Local upload route



// ✅ Basic health check route
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Backend server is running! ✅',
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.send('🚀 VedArambh Server is Running!');
});

app.listen(PORT, () => {
  console.log(`✅ VedArambh backend server running at http://localhost:${PORT}`);
});