import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Authentication middleware
const authMiddleware = async (req, res, next) => {
  try {
    // Step 1: Request headers se token nikalna
    const token = req.header('Authorization')?.replace('Bearer ', '');

    // Step 2: Check karo kya token hai
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided. ❌'
      });
    }

    // Step 3: Token verify karo
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Step 4: Database se user find karo
    const user = await User.findById(decoded.userId).select('-password'); // Password hata ke
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. User not found. ❌'
      });
    }

    // Step 5: User information request object mein add karo
    req.user = user;
    
    // Step 6: Next function call karo (route tak pahuncho)
    next();

  } catch (error) {
    console.error('Auth middleware error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. ❌'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please login again. ❌'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Authentication failed. ❌',
      error: error.message
    });
  }
};

export default authMiddleware;