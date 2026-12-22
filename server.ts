import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { getDb, getDbStatus, initDatabase, saveCollections } from './server/db.ts';
import {
  createToken,
  hashPassword,
  isSafeUrl,
  safeId,
  slugify,
  timingSafeStringMatch,
  toPublicUser,
  verifyPassword,
  verifyToken,
} from './server/security.ts';
import {
  analyzeStudentWeaknesses,
  awardAchievementIfEligible,
  buildPersonalizedRecommendations,
  computeCourseCompletion,
  getAdminMetrics,
  updateStreak,
} from './server/analytics.ts';
import {
  askLearningAssistant,
  generateQuizDrafts,
  isGeminiConfigured,
  type AssistantMode,
} from './server/gemini.ts';
import type {
  Chapter,
  Course,
  LearningMaterial,
  Question,
  Quiz,
  QuizAttempt,
  StudentQuestion,
  Topic,
  TopicBreakdownItem,
  User,
} from './server/types.ts';

interface AuthRequest extends Request {
  user?: User;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

// Security headers (never set X-Frame-Options so preview iframe functions properly)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const UPLOAD_DIR = path.resolve(process.cwd(), 'data', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const user = getDb().users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ error: 'Account no longer exists.' });
    return;
  }
  req.user = user;
  next();
}

function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    const payload = verifyToken(token);
    if (payload) {
      req.user = getDb().users.find((u) => u.id === payload.sub);
    }
  }
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
}

function formatZodError(error: z.ZodError): string {
  return error.issues.map((i) => i.message).join(' ');
}

function isEnvAdminPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_SETUP_PASSWORD && process.env.ADMIN_SETUP_PASSWORD.trim().length >= 6);
}

// ---------- HEALTH & PUBLIC STATS ----------

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    database: getDbStatus(),
    aiConfigured: isGeminiConfigured(),
  });
});

app.get('/api/public/stats', (_req, res) => {
  const db = getDb();
  res.json({
    totalCourses: db.courses.filter((c) => c.published).length,
    totalTopics: db.topics.length,
    totalQuizzes: db.quizzes.filter((q) => q.published).length,
    totalStudents: db.users.filter((u) => u.role === 'student').length,
    totalAttempts: db.quizAttempts.length,
    aiConfigured: isGeminiConfigured(),
    databaseMode: getDbStatus().mode,
  });
});

// ---------- AUTHENTICATION ----------

app.get('/api/auth/admin-status', (_req, res) => {
  const db = getDb();
  const hasAdmin = db.users.some((u) => u.role === 'admin');
  res.json({
    adminExists: hasAdmin,
    envPasswordConfigured: isEnvAdminPasswordConfigured(),
    needsBootstrap: !hasAdmin && !isEnvAdminPasswordConfigured(),
  });
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Enter a valid email address.').max(120),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  department: z.string().trim().max(80).optional(),
  semester: z.string().trim().max(40).optional(),
});

app.post('/api/auth/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const user: User = {
    id: safeId('usr'),
    name: parsed.data.name,
    email,
    passwordHash: hashPassword(parsed.data.password),
    role: 'student',
    bio: '',
    department: parsed.data.department || 'Computer Science & Engineering',
    semester: parsed.data.semester || 'Semester 1',
    points: 0,
    streak: 1,
    lastActiveDate: new Date().toISOString().slice(0, 10),
    isDemo: false,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  db.notifications.push({
    id: safeId('noti'),
    userId: user.id,
    title: 'Welcome to EDU GENIUS',
    message: 'Enroll in your first course and attempt a quiz to unlock smart weakness detection.',
    type: 'info',
    read: false,
    createdAt: new Date().toISOString(),
  });
  await saveCollections(['users', 'notifications']);
  const token = createToken(user.id, user.role);
  res.status(201).json({ token, user: toPublicUser(user) });
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
  expectedRole: z.enum(['student', 'admin']).optional(),
});

app.post('/api/auth/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  const envAdminPass = process.env.ADMIN_SETUP_PASSWORD?.trim();

  // Optional environment-configured admin override (no hardcoded secret)
  if (
    parsed.data.expectedRole === 'admin' &&
    envAdminPass &&
    envAdminPass.length >= 6 &&
    timingSafeStringMatch(parsed.data.password, envAdminPass)
  ) {
    let admin = db.users.find((u) => u.role === 'admin' && u.email.toLowerCase() === email);
    if (!admin) {
      admin = {
        id: safeId('adm'),
        name: 'Platform Administrator',
        email,
        passwordHash: hashPassword(envAdminPass),
        role: 'admin',
        bio: 'EDU GENIUS System Administrator',
        department: 'Administration',
        semester: 'Staff',
        points: 0,
        streak: 0,
        lastActiveDate: new Date().toISOString().slice(0, 10),
        isDemo: false,
        createdAt: new Date().toISOString(),
      };
      db.users.push(admin);
      await saveCollections(['users']);
    }
    const token = createToken(admin.id, 'admin');
    res.json({ token, user: toPublicUser(admin) });
    return;
  }

  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (parsed.data.expectedRole === 'admin' && user.role !== 'admin') {
    res.status(403).json({ error: 'This account does not have administrator privileges.' });
    return;
  }

  updateStreak(user);
  await saveCollections(['users']);
  const token = createToken(user.id, user.role);
  res.json({ token, user: toPublicUser(user) });
});

// One-time atomic first-run admin bootstrap (locks automatically once an admin exists or env secret is set)
const bootstrapSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(8, 'Admin password must be at least 8 characters.').max(128),
});

app.post('/api/auth/bootstrap-admin', async (req, res) => {
  const db = getDb();
  if (db.users.some((u) => u.role === 'admin') || isEnvAdminPasswordConfigured()) {
    res.status(403).json({ error: 'Initial administrator setup is already locked.' });
    return;
  }
  const parsed = bootstrapSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'Email already in use. Choose a dedicated administrator email.' });
    return;
  }
  const admin: User = {
    id: safeId('adm'),
    name: parsed.data.name,
    email,
    passwordHash: hashPassword(parsed.data.password),
    role: 'admin',
    bio: 'EDU GENIUS Platform Administrator',
    department: 'Academic Administration',
    semester: 'Faculty / Admin',
    points: 0,
    streak: 0,
    lastActiveDate: new Date().toISOString().slice(0, 10),
    isDemo: false,
    createdAt: new Date().toISOString(),
  };
  db.users.push(admin);
  await saveCollections(['users']);
  const token = createToken(admin.id, 'admin');
  res.status(201).json({ token, user: toPublicUser(admin) });
});

// Dedicated demo-student preview sign-in (strictly student role, clearly marked demo)
app.post('/api/auth/demo-student', async (_req, res) => {
  const db = getDb();
  const demo = db.users.find((u) => u.id === 'usr_demo_ananya' && u.role === 'student');
  if (!demo) {
    res.status(404).json({ error: 'Demo student profile unavailable.' });
    return;
  }
  const token = createToken(demo.id, 'student');
  res.json({ token, user: toPublicUser(demo) });
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: toPublicUser(req.user!) });
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  bio: z.string().trim().max(400).optional(),
  department: z.string().trim().max(80).optional(),
  semester: z.string().trim().max(40).optional(),
});

app.patch('/api/auth/profile', requireAuth, async (req: AuthRequest, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  const user = req.user!;
  user.name = parsed.data.name;
  if (parsed.data.bio !== undefined) user.bio = parsed.data.bio;
  if (parsed.data.department !== undefined) user.department = parsed.data.department;
  if (parsed.data.semester !== undefined) user.semester = parsed.data.semester;
  await saveCollections(['users']);
  res.json({ user: toPublicUser(user) });
});

// ---------- COURSES, CHAPTERS, TOPICS & MATERIALS ----------

app.get('/api/courses', optionalAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const search = String(req.query.search || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim();
  const includeUnpublished = req.user?.role === 'admin' && req.query.all === 'true';

  const courses = db.courses
    .filter((c) => includeUnpublished || c.published)
    .filter((c) => {
      if (category && category !== 'All' && c.category !== category) return false;
      if (
        search &&
        !c.title.toLowerCase().includes(search) &&
        !c.description.toLowerCase().includes(search) &&
        !c.category.toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    })
    .map((course) => {
      const chapters = db.chapters.filter((ch) => ch.courseId === course.id);
      const topics = db.topics.filter((t) => t.courseId === course.id);
      const quizzes = db.quizzes.filter((q) => q.courseId === course.id && q.published);
      const enrolledCount = db.enrollments.filter((e) => e.courseId === course.id).length;
      const isEnrolled = req.user
        ? db.enrollments.some((e) => e.userId === req.user!.id && e.courseId === course.id)
        : false;
      const completion = req.user
        ? computeCourseCompletion(db, req.user.id, course.id)
        : { completedTopics: 0, totalTopics: topics.length, percentage: 0 };

      return {
        ...course,
        chapterCount: chapters.length,
        topicCount: topics.length,
        quizCount: quizzes.length,
        enrolledCount,
        isEnrolled,
        completion,
      };
    });

  const categories = ['All', ...Array.from(new Set(db.courses.map((c) => c.category)))];
  res.json({ courses, categories });
});

app.get('/api/courses/:id', optionalAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const course = db.courses.find((c) => c.id === req.params.id || c.slug === req.params.id);
  if (!course || (!course.published && req.user?.role !== 'admin')) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const chapters = db.chapters
    .filter((ch) => ch.courseId === course.id)
    .sort((a, b) => a.order - b.order)
    .map((ch) => {
      const chTopics = db.topics
        .filter((t) => t.chapterId === ch.id)
        .sort((a, b) => a.order - b.order)
        .map((t) => {
          const materials = db.learningMaterials
            .filter((m) => m.topicId === t.id)
            .sort((a, b) => a.order - b.order);
          const completed = req.user
            ? db.learningProgress.some(
                (p) => p.userId === req.user!.id && p.topicId === t.id && p.completed
              )
            : false;
          return { ...t, materials, completed };
        });
      return { ...ch, topics: chTopics };
    });

  const quizzes = db.quizzes
    .filter((q) => q.courseId === course.id && (q.published || req.user?.role === 'admin'))
    .map((q) => ({
      ...q,
      questionCount: db.questions.filter((ques) => ques.quizId === q.id).length,
      bestScore: req.user
        ? db.quizAttempts
            .filter((a) => a.userId === req.user!.id && a.quizId === q.id)
            .reduce<number | null>((best, a) => (best === null || a.percentage > best ? a.percentage : best), null)
        : null,
    }));

  const isEnrolled = req.user
    ? db.enrollments.some((e) => e.userId === req.user!.id && e.courseId === course.id)
    : false;
  const completion = req.user
    ? computeCourseCompletion(db, req.user.id, course.id)
    : { completedTopics: 0, totalTopics: db.topics.filter((t) => t.courseId === course.id).length, percentage: 0 };

  res.json({ course, chapters, quizzes, isEnrolled, completion });
});

app.post('/api/enrollments', requireAuth, async (req: AuthRequest, res) => {
  const courseId = String(req.body?.courseId || '').trim();
  const db = getDb();
  const course = db.courses.find((c) => c.id === courseId && c.published);
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }
  const existing = db.enrollments.find((e) => e.userId === req.user!.id && e.courseId === courseId);
  if (existing) {
    res.json({ enrollment: existing, alreadyEnrolled: true });
    return;
  }
  const enrollment = {
    id: safeId('enr'),
    userId: req.user!.id,
    courseId,
    enrolledAt: new Date().toISOString(),
  };
  db.enrollments.push(enrollment);
  awardAchievementIfEligible(
    db,
    req.user!,
    'first_enroll',
    'First Step',
    'Enrolled in your first adaptive course.',
    25
  );
  await saveCollections(['enrollments', 'users', 'achievements', 'notifications']);
  res.status(201).json({ enrollment, points: req.user!.points });
});

app.post('/api/progress/toggle', requireAuth, async (req: AuthRequest, res) => {
  const topicId = String(req.body?.topicId || '').trim();
  const db = getDb();
  const topic = db.topics.find((t) => t.id === topicId);
  if (!topic) {
    res.status(404).json({ error: 'Topic not found.' });
    return;
  }

  // Ensure student is enrolled automatically if toggling from course workspace
  let enrollment = db.enrollments.find((e) => e.userId === req.user!.id && e.courseId === topic.courseId);
  if (!enrollment) {
    enrollment = {
      id: safeId('enr'),
      userId: req.user!.id,
      courseId: topic.courseId,
      enrolledAt: new Date().toISOString(),
    };
    db.enrollments.push(enrollment);
  }

  const existingIdx = db.learningProgress.findIndex(
    (p) => p.userId === req.user!.id && p.topicId === topicId
  );

  let completed = true;
  if (existingIdx >= 0) {
    db.learningProgress[existingIdx].completed = !db.learningProgress[existingIdx].completed;
    db.learningProgress[existingIdx].completedAt = new Date().toISOString();
    completed = db.learningProgress[existingIdx].completed;
  } else {
    db.learningProgress.push({
      id: safeId('lp'),
      userId: req.user!.id,
      courseId: topic.courseId,
      topicId,
      completed: true,
      completedAt: new Date().toISOString(),
    });
    req.user!.points += 25;
  }

  const completion = computeCourseCompletion(db, req.user!.id, topic.courseId);
  if (completion.percentage === 100 && !enrollment.completedAt) {
    enrollment.completedAt = new Date().toISOString();
    awardAchievementIfEligible(
      db,
      req.user!,
      `course_${topic.courseId}`,
      'Course Finisher',
      'Completed every topic inside a course.',
      100
    );
  }

  updateStreak(req.user!);
  await saveCollections(['learningProgress', 'enrollments', 'users', 'achievements', 'notifications']);
  res.json({ completed, completion, points: req.user!.points });
});

app.get('/api/materials/:id/download', requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const mat = db.learningMaterials.find((m) => m.id === req.params.id);
  if (!mat) {
    res.status(404).json({ error: 'Learning material not found.' });
    return;
  }

  // If uploaded file exists in UPLOAD_DIR, confine path strictly
  if (mat.url && mat.url.startsWith('/api/uploads/')) {
    const filename = path.basename(mat.url);
    const resolved = path.resolve(UPLOAD_DIR, filename);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Resource file missing.' });
      return;
    }
    res.download(resolved, mat.downloadName || filename);
    return;
  }

  const safeName = (mat.downloadName || `${slugify(mat.title) || 'study-material'}.txt`).replace(/[^a-zA-Z0-9._-]/g, '_');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.send(`${mat.title}\n${'='.repeat(mat.title.length)}\n\n${mat.content}\n`);
});

// ---------- INTELLIGENT QUIZ ENGINE (SERVER-SIDE ANSWER PROTECTION) ----------

app.get('/api/quizzes', optionalAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const courseId = String(req.query.courseId || '').trim();
  const quizzes = db.quizzes
    .filter((q) => q.published || req.user?.role === 'admin')
    .filter((q) => !courseId || q.courseId === courseId)
    .map((q) => {
      const course = db.courses.find((c) => c.id === q.courseId);
      const attempts = req.user
        ? db.quizAttempts.filter((a) => a.userId === req.user!.id && a.quizId === q.id)
        : [];
      const bestScore =
        attempts.length > 0 ? Math.max(...attempts.map((a) => a.percentage)) : null;
      return {
        ...q,
        courseTitle: course?.title || 'Course',
        questionCount: db.questions.filter((ques) => ques.quizId === q.id).length,
        attemptCount: attempts.length,
        bestScore,
      };
    });
  res.json({ quizzes });
});

app.get('/api/quizzes/:id', requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const quiz = db.quizzes.find((q) => q.id === req.params.id);
  if (!quiz || (!quiz.published && req.user!.role !== 'admin')) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  const course = db.courses.find((c) => c.id === quiz.courseId);

  // CRITICAL SECURITY: Never transmit correctIndex or explanation to students before submission!
  const questions: StudentQuestion[] = db.questions
    .filter((q) => q.quizId === quiz.id)
    .sort((a, b) => a.order - b.order)
    .map(({ correctIndex: _c, explanation: _e, ...studentSafe }) => studentSafe);

  res.json({
    quiz: { ...quiz, courseTitle: course?.title || 'Course' },
    questions,
  });
});

const submitQuizSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(3)),
  timeSpentSeconds: z.number().int().min(0).max(7200).default(0),
});

app.post('/api/quizzes/:id/submit', requireAuth, async (req: AuthRequest, res) => {
  const parsed = submitQuizSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quiz submission payload.' });
    return;
  }
  const db = getDb();
  const quiz = db.quizzes.find((q) => q.id === req.params.id);
  if (!quiz || (!quiz.published && req.user!.role !== 'admin')) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  const quizQuestions = db.questions
    .filter((q) => q.quizId === quiz.id)
    .sort((a, b) => a.order - b.order);

  if (quizQuestions.length === 0) {
    res.status(400).json({ error: 'This quiz has no questions yet.' });
    return;
  }

  let score = 0;
  const tagMap = new Map<string, { topicId?: string; correct: number; total: number }>();

  const review = quizQuestions.map((q) => {
    const selected = parsed.data.answers[q.id];
    const isCorrect = selected === q.correctIndex;
    if (isCorrect) score += 1;

    const entry = tagMap.get(q.conceptTag) || { topicId: q.topicId, correct: 0, total: 0 };
    entry.total += 1;
    if (isCorrect) entry.correct += 1;
    tagMap.set(q.conceptTag, entry);

    return {
      questionId: q.id,
      prompt: q.prompt,
      options: q.options,
      conceptTag: q.conceptTag,
      selectedIndex: typeof selected === 'number' ? selected : null,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const totalQuestions = quizQuestions.length;
  const percentage = Math.round((score / totalQuestions) * 100);
  const passed = percentage >= quiz.passingPercentage;

  const topicBreakdown: TopicBreakdownItem[] = Array.from(tagMap.entries()).map(
    ([conceptTag, stat]) => ({
      conceptTag,
      topicId: stat.topicId,
      correct: stat.correct,
      total: stat.total,
      percentage: Math.round((stat.correct / stat.total) * 100),
    })
  );

  const attempt: QuizAttempt = {
    id: safeId('att'),
    userId: req.user!.id,
    quizId: quiz.id,
    courseId: quiz.courseId,
    answers: parsed.data.answers,
    score,
    totalQuestions,
    percentage,
    passed,
    timeSpentSeconds: parsed.data.timeSpentSeconds,
    topicBreakdown,
    submittedAt: new Date().toISOString(),
  };

  db.quizAttempts.push(attempt);

  // Award verified points for legitimate quiz completion
  let earnedPoints = 0;
  if (passed) {
    earnedPoints = 50;
    req.user!.points += earnedPoints;
  } else {
    earnedPoints = 15;
    req.user!.points += earnedPoints;
  }

  awardAchievementIfEligible(
    db,
    req.user!,
    'first_quiz',
    'Assessment Pioneer',
    'Completed your first server-verified assessment.',
    25
  );
  if (percentage === 100) {
    awardAchievementIfEligible(
      db,
      req.user!,
      'quiz_ace',
      'Perfect Score',
      'Achieved 100% on an assessment.',
      100
    );
  }
  updateStreak(req.user!);

  const weaknessAnalysis = analyzeStudentWeaknesses(db, req.user!.id);
  const recommendations = buildPersonalizedRecommendations(db, req.user!.id);
  db.recommendations = [
    ...db.recommendations.filter((r) => r.userId !== req.user!.id),
    ...recommendations,
  ];

  // Add notification summarizing result
  const weakest = topicBreakdown.sort((a, b) => a.percentage - b.percentage)[0];
  db.notifications.push({
    id: safeId('noti'),
    userId: req.user!.id,
    title: `Quiz Graded: ${percentage}% on ${quiz.title}`,
    message:
      weakest && weakest.percentage < 50
        ? `Revise ${weakest.conceptTag} (${weakest.percentage}%) to raise your mastery.`
        : `You earned +${earnedPoints} learning points.`,
    type: passed ? 'success' : 'warning',
    read: false,
    createdAt: new Date().toISOString(),
  });

  await saveCollections(['quizAttempts', 'users', 'achievements', 'recommendations', 'notifications']);

  res.status(201).json({
    attempt,
    review,
    earnedPoints,
    totalPoints: req.user!.points,
    weaknessAnalysis,
  });
});

app.get('/api/attempts', requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const attempts = db.quizAttempts
    .filter((a) => a.userId === req.user!.id)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .map((a) => {
      const quiz = db.quizzes.find((q) => q.id === a.quizId);
      const course = db.courses.find((c) => c.id === a.courseId);
      return {
        ...a,
        quizTitle: quiz?.title || 'Quiz',
        courseTitle: course?.title || 'Course',
      };
    });
  res.json({ attempts });
});

// ---------- ANALYTICS, RECOMMENDATIONS, LEADERBOARD & NOTIFICATIONS ----------

app.get('/api/analytics/student', requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const enrollments = db.enrollments.filter((e) => e.userId === userId);
  const enrolledCourses = enrollments
    .map((e) => {
      const course = db.courses.find((c) => c.id === e.courseId);
      if (!course) return null;
      const completion = computeCourseCompletion(db, userId, course.id);
      return { ...course, enrolledAt: e.enrolledAt, completedAt: e.completedAt, completion };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const completedCoursesCount = enrolledCourses.filter((c) => c.completion.percentage === 100).length;
  const overallCompletion =
    enrolledCourses.length > 0
      ? Math.round(
          enrolledCourses.reduce((s, c) => s + c.completion.percentage, 0) / enrolledCourses.length
        )
      : 0;

  const attempts = db.quizAttempts.filter((a) => a.userId === userId);
  const averageScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length)
      : 0;
  const highestScore =
    attempts.length > 0 ? Math.max(...attempts.map((a) => a.percentage)) : 0;

  const weaknessAnalysis = analyzeStudentWeaknesses(db, userId);
  const recommendations = buildPersonalizedRecommendations(db, userId);
  const achievements = db.achievements
    .filter((a) => a.userId === userId)
    .sort((a, b) => b.earnedAt.localeCompare(a.earnedAt));

  const recentActivity = [
    ...attempts.map((a) => {
      const quiz = db.quizzes.find((q) => q.id === a.quizId);
      return {
        id: a.id,
        type: 'quiz' as const,
        title: `Completed ${quiz?.title || 'Quiz'}`,
        detail: `Score: ${a.score}/${a.totalQuestions} (${a.percentage}%)`,
        timestamp: a.submittedAt,
      };
    }),
    ...db.learningProgress
      .filter((p) => p.userId === userId && p.completed)
      .map((p) => {
        const topic = db.topics.find((t) => t.id === p.topicId);
        return {
          id: p.id,
          type: 'topic' as const,
          title: `Finished ${topic?.title || 'Topic'}`,
          detail: topic?.conceptTag || 'Lesson completed',
          timestamp: p.completedAt,
        };
      }),
  ]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 10);

  const quizHistory = attempts
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .map((a) => ({
      ...a,
      quizTitle: db.quizzes.find((q) => q.id === a.quizId)?.title || 'Quiz',
      courseTitle: db.courses.find((c) => c.id === a.courseId)?.title || 'Course',
    }));

  res.json({
    summary: {
      enrolledCoursesCount: enrolledCourses.length,
      availableCoursesCount: db.courses.filter((c) => c.published).length,
      completedCoursesCount,
      overallCompletion,
      totalQuizzesAttempted: attempts.length,
      averageScore,
      highestScore,
      points: req.user!.points,
      streak: req.user!.streak,
    },
    enrolledCourses,
    weaknessAnalysis,
    recommendations,
    achievements,
    recentActivity,
    quizHistory,
  });
});

app.get('/api/leaderboard', optionalAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const leaders = db.users
    .filter((u) => u.role === 'student')
    .sort((a, b) => b.points - a.points)
    .slice(0, 15)
    .map((u, idx) => {
      const attempts = db.quizAttempts.filter((a) => a.userId === u.id);
      const avg =
        attempts.length > 0
          ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length)
          : 0;
      const completedCourses = db.enrollments.filter(
        (e) => e.userId === u.id && computeCourseCompletion(db, u.id, e.courseId).percentage === 100
      ).length;
      return {
        rank: idx + 1,
        id: u.id,
        name: u.name,
        department: u.department,
        points: u.points,
        streak: u.streak,
        avgScore: avg,
        completedCourses,
        badgeCount: db.achievements.filter((a) => a.userId === u.id).length,
        isDemo: u.isDemo,
        isCurrentUser: req.user?.id === u.id,
      };
    });
  res.json({ leaderboard: leaders });
});

app.get('/api/notifications', requireAuth, (req: AuthRequest, res) => {
  const notifications = getDb()
    .notifications.filter((n) => n.userId === req.user!.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20);
  res.json({ notifications });
});

app.post('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
  const db = getDb();
  for (const n of db.notifications) {
    if (n.userId === req.user!.id) n.read = true;
  }
  await saveCollections(['notifications']);
  res.json({ ok: true });
});

// ---------- AI GENIUS LEARNING ASSISTANT ----------

app.get('/api/ai/status', requireAuth, (_req, res) => {
  res.json({ configured: isGeminiConfigured(), model: isGeminiConfigured() ? 'gemini-helium' : 'demo-fallback' });
});

const aiAssistantSchema = z.object({
  mode: z.enum(['ask', 'simple', 'step_by_step', 'summarize', 'practice', 'hint', 'recommend']),
  prompt: z.string().trim().min(2, 'Enter a question or topic prompt.').max(1500),
  courseId: z.string().optional(),
  topicId: z.string().optional(),
});

app.post('/api/ai/assistant', requireAuth, async (req: AuthRequest, res) => {
  const parsed = aiAssistantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  const db = getDb();
  const course = parsed.data.courseId ? db.courses.find((c) => c.id === parsed.data.courseId) : undefined;
  const topic = parsed.data.topicId ? db.topics.find((t) => t.id === parsed.data.topicId) : undefined;
  const materials = topic
    ? db.learningMaterials
        .filter((m) => m.topicId === topic.id)
        .map((m) => `${m.title}:\n${m.content}`)
        .join('\n\n')
    : undefined;
  const analysis = analyzeStudentWeaknesses(db, req.user!.id);

  try {
    const response = await askLearningAssistant({
      mode: parsed.data.mode as AssistantMode,
      prompt: parsed.data.prompt,
      courseTitle: course?.title,
      topicTitle: topic?.title,
      materialContext: materials,
      weakTopics: analysis.weakTopics.map((w) => w.conceptTag),
    });
    res.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach AI assistant.';
    res.status(502).json({ error: message });
  }
});

// ---------- ADMINISTRATOR ROUTES (STRICT RBAC) ----------

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const db = getDb();
  res.json({
    metrics: getAdminMetrics(db),
    database: getDbStatus(),
    aiConfigured: isGeminiConfigured(),
  });
});

app.get('/api/admin/students', requireAdmin, (_req, res) => {
  const db = getDb();
  const students = db.users
    .filter((u) => u.role === 'student')
    .map((u) => {
      const enrollments = db.enrollments.filter((e) => e.userId === u.id).length;
      const attempts = db.quizAttempts.filter((a) => a.userId === u.id);
      const avgScore =
        attempts.length > 0
          ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length)
          : 0;
      const weakness = analyzeStudentWeaknesses(db, u.id);
      return {
        ...toPublicUser(u),
        enrolledCourses: enrollments,
        quizzesAttempted: attempts.length,
        avgScore,
        weakTopicCount: weakness.weakTopics.length,
        topWeakTopic: weakness.weakTopics[0]?.conceptTag || null,
      };
    });
  res.json({ students });
});

app.get('/api/admin/attempts', requireAdmin, (_req, res) => {
  const db = getDb();
  const attempts = db.quizAttempts
    .slice()
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .map((a) => {
      const user = db.users.find((u) => u.id === a.userId);
      const quiz = db.quizzes.find((q) => q.id === a.quizId);
      const course = db.courses.find((c) => c.id === a.courseId);
      return {
        ...a,
        studentName: user?.name || 'Student',
        studentEmail: user?.email || '',
        isDemo: Boolean(user?.isDemo),
        quizTitle: quiz?.title || 'Quiz',
        courseTitle: course?.title || 'Course',
      };
    });
  res.json({ attempts });
});

const courseSchema = z.object({
  title: z.string().trim().min(3).max(120),
  category: z.string().trim().min(2).max(60),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  description: z.string().trim().min(10).max(1000),
  instructor: z.string().trim().min(2).max(80),
  duration: z.string().trim().min(2).max(40),
  thumbnail: z.string().trim().max(500).optional(),
  published: z.boolean().optional(),
});

app.post('/api/admin/courses', requireAdmin, async (req, res) => {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  if (!isSafeUrl(parsed.data.thumbnail)) {
    res.status(400).json({ error: 'Thumbnail URL must use http, https, or local /src/ path.' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const course: Course = {
    id: safeId('crs'),
    title: parsed.data.title,
    slug: `${slugify(parsed.data.title)}-${Math.floor(Math.random() * 900 + 100)}`,
    category: parsed.data.category,
    level: parsed.data.level,
    description: parsed.data.description,
    instructor: parsed.data.instructor,
    duration: parsed.data.duration,
    thumbnail: parsed.data.thumbnail || '/src/assets/images/course_web_dev_1797963455773.jpg',
    published: parsed.data.published ?? true,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  };
  db.courses.push(course);
  await saveCollections(['courses']);
  res.status(201).json({ course });
});

app.patch('/api/admin/courses/:id', requireAdmin, async (req, res) => {
  const parsed = courseSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  if (parsed.data.thumbnail && !isSafeUrl(parsed.data.thumbnail)) {
    res.status(400).json({ error: 'Invalid thumbnail URL scheme.' });
    return;
  }
  const db = getDb();
  const course = db.courses.find((c) => c.id === req.params.id);
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }
  Object.assign(course, parsed.data, { updatedAt: new Date().toISOString() });
  await saveCollections(['courses']);
  res.json({ course });
});

app.delete('/api/admin/courses/:id', requireAdmin, async (req, res) => {
  const db = getDb();
  const id = req.params.id;
  if (!db.courses.some((c) => c.id === id)) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }
  const deletedQuizIds = new Set(db.quizzes.filter((q) => q.courseId === id).map((q) => q.id));
  db.courses = db.courses.filter((c) => c.id !== id);
  db.chapters = db.chapters.filter((ch) => ch.courseId !== id);
  db.topics = db.topics.filter((t) => t.courseId !== id);
  db.learningMaterials = db.learningMaterials.filter((m) => m.courseId !== id);
  db.enrollments = db.enrollments.filter((e) => e.courseId !== id);
  db.learningProgress = db.learningProgress.filter((p) => p.courseId !== id);
  db.quizzes = db.quizzes.filter((q) => q.courseId !== id);
  db.questions = db.questions.filter((q) => !deletedQuizIds.has(q.quizId));
  db.quizAttempts = db.quizAttempts.filter((a) => a.courseId !== id);
  await saveCollections([
    'courses',
    'chapters',
    'topics',
    'learningMaterials',
    'enrollments',
    'learningProgress',
    'quizzes',
    'questions',
    'quizAttempts',
  ]);
  res.json({ ok: true });
});

const chapterSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(400).default(''),
});

app.post('/api/admin/chapters', requireAdmin, async (req, res) => {
  const parsed = chapterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  const db = getDb();
  if (!db.courses.some((c) => c.id === parsed.data.courseId)) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }
  const maxOrder = db.chapters
    .filter((ch) => ch.courseId === parsed.data.courseId)
    .reduce((m, c) => Math.max(m, c.order), 0);
  const chapter: Chapter = {
    id: safeId('ch'),
    courseId: parsed.data.courseId,
    title: parsed.data.title,
    description: parsed.data.description,
    order: maxOrder + 1,
  };
  db.chapters.push(chapter);
  await saveCollections(['chapters']);
  res.status(201).json({ chapter });
});

app.delete('/api/admin/chapters/:id', requireAdmin, async (req, res) => {
  const db = getDb();
  const id = req.params.id;
  db.chapters = db.chapters.filter((ch) => ch.id !== id);
  const removedTopics = new Set(db.topics.filter((t) => t.chapterId === id).map((t) => t.id));
  db.topics = db.topics.filter((t) => t.chapterId !== id);
  db.learningMaterials = db.learningMaterials.filter((m) => m.chapterId !== id && !removedTopics.has(m.topicId));
  await saveCollections(['chapters', 'topics', 'learningMaterials']);
  res.json({ ok: true });
});

const topicSchema = z.object({
  courseId: z.string().min(1),
  chapterId: z.string().min(1),
  title: z.string().trim().min(2).max(120),
  summary: z.string().trim().max(500).default(''),
  estimatedMinutes: z.number().int().min(5).max(240).default(20),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  conceptTag: z.string().trim().min(2).max(48),
});

app.post('/api/admin/topics', requireAdmin, async (req, res) => {
  const parsed = topicSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  const db = getDb();
  if (!db.chapters.some((ch) => ch.id === parsed.data.chapterId && ch.courseId === parsed.data.courseId)) {
    res.status(404).json({ error: 'Chapter not found in specified course.' });
    return;
  }
  const maxOrder = db.topics
    .filter((t) => t.courseId === parsed.data.courseId)
    .reduce((m, t) => Math.max(m, t.order), 0);
  const topic: Topic = {
    id: safeId('top'),
    ...parsed.data,
    order: maxOrder + 1,
  };
  db.topics.push(topic);
  await saveCollections(['topics']);
  res.status(201).json({ topic });
});

app.delete('/api/admin/topics/:id', requireAdmin, async (req, res) => {
  const db = getDb();
  const id = req.params.id;
  db.topics = db.topics.filter((t) => t.id !== id);
  db.learningMaterials = db.learningMaterials.filter((m) => m.topicId !== id);
  await saveCollections(['topics', 'learningMaterials']);
  res.json({ ok: true });
});

const materialSchema = z.object({
  courseId: z.string().min(1),
  chapterId: z.string().min(1),
  topicId: z.string().min(1),
  title: z.string().trim().min(2).max(120),
  type: z.enum(['text', 'pdf', 'video', 'image', 'resource']),
  content: z.string().trim().min(2).max(20000),
  url: z.string().trim().max(600).optional(),
  downloadName: z.string().trim().max(120).optional(),
});

app.post('/api/admin/materials', requireAdmin, async (req, res) => {
  const parsed = materialSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  if (!isSafeUrl(parsed.data.url)) {
    res.status(400).json({ error: 'Material URL must use http or https.' });
    return;
  }
  const db = getDb();
  const maxOrder = db.learningMaterials
    .filter((m) => m.topicId === parsed.data.topicId)
    .reduce((m, item) => Math.max(m, item.order), 0);
  const material: LearningMaterial = {
    id: safeId('mat'),
    ...parsed.data,
    order: maxOrder + 1,
  };
  db.learningMaterials.push(material);
  await saveCollections(['learningMaterials']);
  res.status(201).json({ material });
});

// Safe base64 file upload for admin learning resources (PDF/TXT/MD/PNG/JPG, max 2MB)
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.md', '.png', '.jpg', '.jpeg']);
const uploadSchema = z.object({
  filename: z.string().trim().min(1).max(120),
  contentBase64: z.string().min(1).max(3_000_000),
});

app.post('/api/admin/materials/upload', requireAdmin, (req, res) => {
  const parsed = uploadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid file upload payload.' });
    return;
  }
  const ext = path.extname(parsed.data.filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    res.status(400).json({ error: 'Allowed file types: PDF, TXT, MD, PNG, JPG.' });
    return;
  }
  const cleanBase = path.basename(parsed.data.filename, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  const storedName = `${Date.now()}_${cleanBase}${ext}`;
  const resolved = path.resolve(UPLOAD_DIR, storedName);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid file path.' });
    return;
  }
  const buffer = Buffer.from(parsed.data.contentBase64, 'base64');
  if (buffer.length > 2 * 1024 * 1024) {
    res.status(400).json({ error: 'File exceeds the 2 MB upload limit.' });
    return;
  }
  fs.writeFileSync(resolved, buffer);
  res.status(201).json({ url: `/api/uploads/${storedName}`, downloadName: `${cleanBase}${ext}` });
});

app.get('/api/uploads/:filename', (req, res) => {
  const filename = path.basename(String(req.params.filename || ''));
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    res.status(400).json({ error: 'Unsupported file type.' });
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }
  res.setHeader('Content-Disposition', 'inline');
  res.sendFile(resolved);
});

app.delete('/api/admin/materials/:id', requireAdmin, async (req, res) => {
  const db = getDb();
  db.learningMaterials = db.learningMaterials.filter((m) => m.id !== req.params.id);
  await saveCollections(['learningMaterials']);
  res.json({ ok: true });
});

// Admin Quizzes + Full Question Editing + AI Quiz Generation
app.get('/api/admin/quizzes', requireAdmin, (_req, res) => {
  const db = getDb();
  const quizzes = db.quizzes.map((q) => {
    const course = db.courses.find((c) => c.id === q.courseId);
    const questions = db.questions
      .filter((ques) => ques.quizId === q.id)
      .sort((a, b) => a.order - b.order);
    return {
      ...q,
      courseTitle: course?.title || 'Course',
      questions,
    };
  });
  res.json({ quizzes });
});

const questionDraftSchema = z.object({
  id: z.string().optional(),
  topicId: z.string().optional(),
  conceptTag: z.string().trim().min(1).max(48),
  prompt: z.string().trim().min(5).max(800),
  options: z.array(z.string().trim().min(1).max(300)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().max(800).default(''),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
});

const adminQuizSchema = z.object({
  courseId: z.string().min(1),
  chapterId: z.string().optional(),
  topicId: z.string().optional(),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().max(600).default(''),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  durationMinutes: z.number().int().min(2).max(120).default(10),
  passingPercentage: z.number().int().min(10).max(100).default(60),
  published: z.boolean().default(false),
  isAiGenerated: z.boolean().default(false),
  questions: z.array(questionDraftSchema).min(1).max(30),
});

app.post('/api/admin/quizzes', requireAdmin, async (req, res) => {
  const parsed = adminQuizSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  const db = getDb();
  if (!db.courses.some((c) => c.id === parsed.data.courseId)) {
    res.status(404).json({ error: 'Selected course not found.' });
    return;
  }
  const quiz: Quiz = {
    id: safeId('qz'),
    courseId: parsed.data.courseId,
    chapterId: parsed.data.chapterId,
    topicId: parsed.data.topicId,
    title: parsed.data.title,
    description: parsed.data.description,
    difficulty: parsed.data.difficulty,
    durationMinutes: parsed.data.durationMinutes,
    passingPercentage: parsed.data.passingPercentage,
    published: parsed.data.published,
    isAiGenerated: parsed.data.isAiGenerated,
    createdAt: new Date().toISOString(),
  };
  db.quizzes.push(quiz);
  const newQuestions: Question[] = parsed.data.questions.map((q, idx) => ({
    id: safeId('q'),
    quizId: quiz.id,
    topicId: q.topicId || parsed.data.topicId,
    conceptTag: q.conceptTag,
    prompt: q.prompt,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    difficulty: q.difficulty,
    order: idx + 1,
  }));
  db.questions.push(...newQuestions);
  await saveCollections(['quizzes', 'questions']);
  res.status(201).json({ quiz, questions: newQuestions });
});

app.patch('/api/admin/quizzes/:id', requireAdmin, async (req, res) => {
  const db = getDb();
  const quiz = db.quizzes.find((q) => q.id === req.params.id);
  if (!quiz) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  if (typeof req.body?.published === 'boolean') {
    quiz.published = req.body.published;
  }
  if (typeof req.body?.title === 'string' && req.body.title.trim().length >= 3) {
    quiz.title = req.body.title.trim();
  }
  if (Array.isArray(req.body?.questions)) {
    const parsedQs = z.array(questionDraftSchema).min(1).safeParse(req.body.questions);
    if (!parsedQs.success) {
      res.status(400).json({ error: formatZodError(parsedQs.error) });
      return;
    }
    db.questions = db.questions.filter((q) => q.quizId !== quiz.id);
    const updated = parsedQs.data.map((q, idx) => ({
      id: q.id || safeId('q'),
      quizId: quiz.id,
      topicId: q.topicId || quiz.topicId,
      conceptTag: q.conceptTag,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      difficulty: q.difficulty,
      order: idx + 1,
    }));
    db.questions.push(...updated);
  }
  await saveCollections(['quizzes', 'questions']);
  res.json({ quiz, questions: db.questions.filter((q) => q.quizId === quiz.id) });
});

app.delete('/api/admin/quizzes/:id', requireAdmin, async (req, res) => {
  const db = getDb();
  const id = req.params.id;
  db.quizzes = db.quizzes.filter((q) => q.id !== id);
  db.questions = db.questions.filter((q) => q.quizId !== id);
  db.quizAttempts = db.quizAttempts.filter((a) => a.quizId !== id);
  await saveCollections(['quizzes', 'questions', 'quizAttempts']);
  res.json({ ok: true });
});

const aiGenQuizSchema = z.object({
  courseId: z.string().min(1),
  topicTitle: z.string().trim().min(2).max(120),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  questionCount: z.number().int().min(2).max(10),
  questionType: z.string().trim().max(80).optional(),
});

app.post('/api/admin/ai/generate-quiz', requireAdmin, async (req, res) => {
  const parsed = aiGenQuizSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  const db = getDb();
  const course = db.courses.find((c) => c.id === parsed.data.courseId);
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }
  try {
    const result = await generateQuizDrafts({
      courseTitle: course.title,
      topicTitle: parsed.data.topicTitle,
      difficulty: parsed.data.difficulty,
      questionCount: parsed.data.questionCount,
      questionType: parsed.data.questionType,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate quiz questions.';
    res.status(502).json({ error: message });
  }
});

// Serve SPA in production or Vite middleware in development
async function startServer() {
  await initDatabase();
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`EDU GENIUS server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EDU GENIUS server:', err);
  process.exit(1);
});
