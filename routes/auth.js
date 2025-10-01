import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// Debug log
console.log('🔍 Routes file - User model:', User ? 'Loaded' : 'Not loaded');

// ✅ HEALTH CHECK ROUTE
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Auth routes are working! ✅',
    timestamp: new Date().toISOString()
  });
});

// ✅ USER REGISTRATION ROUTE
router.post('/register', async (req, res) => {
  console.log('✅ Register endpoint hit');
  
  try {
    const { name, email, password, role, age, classGrade, bio } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are required ❌'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists ❌'
      });
    }

    // Password encryption
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = new User({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'student',
      age: age || undefined,
      classGrade: classGrade || '',
      bio: bio || ''
    });

    // Save user to database
    const savedUser = await newUser.save();

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: savedUser._id,
        email: savedUser.email,
        role: savedUser.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Success response
    res.status(201).json({
      success: true,
      message: 'User registered successfully! ✅',
      token: token,
      user: {
        id: savedUser._id,
        name: savedUser.name,
        email: savedUser.email,
        role: savedUser.role,
        classGrade: savedUser.classGrade,
        age: savedUser.age
      }
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Error in user registration ❌',
      error: error.message
    });
  }
});

// ✅ USER LOGIN ROUTE
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required ❌'
      });
    }

    // Find user in database
    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email or password ❌'
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email or password ❌'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id,
        email: user.email,
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Success response
    res.json({
      success: true,
      message: 'Login successful! ✅',
      token: token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        classGrade: user.classGrade,
        age: user.age,
        profilePhoto: user.profilePhoto,
        bio: user.bio
      }
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error in login process ❌',
      error: error.message
    });
  }
});

// ✅ PROTECTED PROFILE ROUTE (Requires authentication)
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Profile fetched successfully! ✅',
      user: req.user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching profile ❌',
      error: error.message
    });
  }
});

// ✅ TEST ROUTE (For development only)
router.post('/test', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Test endpoint works! ✅',
      data: req.body,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Test failed ❌',
      error: error.message
    });
  }
});

export default router;