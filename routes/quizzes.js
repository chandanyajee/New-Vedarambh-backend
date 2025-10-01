import express from 'express';
import Quiz from '../models/Quiz.js';
import Course from '../models/Course.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// ✅ CREATE QUIZ (Teacher only)
router.post('/create', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can create quizzes ❌'
      });
    }

    const { title, description, courseId, questions, timeLimit, passingScore } = req.body;

    // Check if teacher owns the course
    const course = await Course.findById(courseId);
    if (!course || course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only create quizzes for your own courses ❌'
      });
    }

    const newQuiz = new Quiz({
      title,
      description,
      course: courseId,
      questions,
      timeLimit,
      passingScore
    });

    const savedQuiz = await newQuiz.save();

    // Add quiz to course
    course.quizzes.push(savedQuiz._id);
    await course.save();

    res.status(201).json({
      success: true,
      message: 'Quiz created successfully! ✅',
      quiz: savedQuiz
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating quiz ❌',
      error: error.message
    });
  }
});

// ✅ GET QUIZ FOR STUDENT
router.get('/:quizId', authMiddleware, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId)
      .populate('course', 'title teacher');
    
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found ❌'
      });
    }

    // Check if student is enrolled in the course
    const course = await Course.findOne({
      _id: quiz.course._id,
      'students.student': req.user._id
    });

    if (!course && req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course ❌'
      });
    }

    res.json({
      success: true,
      message: 'Quiz fetched successfully! ✅',
      quiz: quiz
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching quiz ❌',
      error: error.message
    });
  }
});

// ✅ SUBMIT QUIZ ATTEMPT
router.post('/:quizId/submit', authMiddleware, async (req, res) => {
  try {
    const { answers, timeSpent } = req.body;
    
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found ❌'
      });
    }

    // Calculate score
    let score = 0;
    let totalPoints = 0;

    quiz.questions.forEach(question => {
      totalPoints += question.points;
      const studentAnswer = answers.find(a => a.questionId === question._id.toString());
      
      if (studentAnswer) {
        if (question.questionType === 'multiple-choice') {
          const correctOption = question.options.find(opt => opt.isCorrect);
          if (correctOption && studentAnswer.answer === correctOption.text) {
            score += question.points;
          }
        } else if (question.questionType === 'true-false') {
          // Implement true-false logic
        } else if (question.questionType === 'short-answer') {
          // Implement short-answer logic (basic string match)
        }
      }
    });

    const percentage = Math.round((score / totalPoints) * 100);
    const passed = percentage >= quiz.passingScore;

    // Save attempt to database (you'll need a QuizAttempt model)
    const attemptData = {
      student: req.user._id,
      quiz: quiz._id,
      answers: answers,
      score: percentage,
      passed: passed,
      timeSpent: timeSpent,
      submittedAt: new Date()
    };

    res.json({
      success: true,
      message: `Quiz submitted! You scored ${percentage}% - ${passed ? 'PASSED' : 'FAILED'} ✅`,
      result: {
        score: percentage,
        passed: passed,
        correctAnswers: score,
        totalQuestions: quiz.questions.length,
        timeSpent: timeSpent
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error submitting quiz ❌',
      error: error.message
    });
  }
});



// ✅ CREATE DEMO QUIZ (Testing ke liye)
router.post('/demo-create', authMiddleware, async (req, res) => {
  try {
    const { courseId } = req.body;

    // Demo quiz data
    const demoQuiz = {
      title: "Sample Sanatan Dharma Quiz",
      description: "Test your knowledge about Sanatan Dharma basics",
      course: courseId,
      questions: [
        {
          questionText: "What is the ultimate goal of human life according to Sanatan Dharma?",
          questionType: "multiple-choice",
          options: [
            { text: "Wealth accumulation", isCorrect: false },
            { text: "Moksha (Liberation)", isCorrect: true },
            { text: "Fame and recognition", isCorrect: false },
            { text: "Power and control", isCorrect: false }
          ],
          explanation: "Moksha is considered the ultimate goal - liberation from the cycle of birth and death.",
          points: 1
        },
        {
          questionText: "The Bhagavad Gita is part of which great epic?",
          questionType: "multiple-choice",
          options: [
            { text: "Ramayana", isCorrect: false },
            { text: "Mahabharata", isCorrect: true },
            { text: "Vedas", isCorrect: false },
            { text: "Puranas", isCorrect: false }
          ],
          explanation: "Bhagavad Gita is part of the Mahabharata, specifically the Bhishma Parva.",
          points: 1
        },
        {
          questionText: "How many Vedas are there in Sanatan Dharma?",
          questionType: "multiple-choice",
          options: [
            { text: "Three", isCorrect: false },
            { text: "Four", isCorrect: true },
            { text: "Five", isCorrect: false },
            { text: "Seven", isCorrect: false }
          ],
          explanation: "There are four Vedas: Rigveda, Yajurveda, Samaveda, and Atharvaveda.",
          points: 1
        }
      ],
      timeLimit: 10,
      passingScore: 70,
      isPublished: true
    };

    const newQuiz = new Quiz(demoQuiz);
    const savedQuiz = await newQuiz.save();

    // Add quiz to course
    const course = await Course.findById(courseId);
    if (course) {
      if (!course.quizzes) course.quizzes = [];
      course.quizzes.push(savedQuiz._id);
      await course.save();
    }

    res.status(201).json({
      success: true,
      message: 'Demo quiz created successfully! ✅',
      quiz: savedQuiz
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating demo quiz ❌',
      error: error.message
    });
  }
});

export default router;