// routes/dashboard.js
router.get('/student', authMiddleware, async (req, res) => {
  // Student ka dashboard data
});

router.get('/teacher', authMiddleware, async (req, res) => {
  // Teacher ka dashboard (courses, students, analytics)
});