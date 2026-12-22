import type {
  Achievement,
  DatabaseSchema,
  QuizAttempt,
  Recommendation,
  TopicBreakdownItem,
  User,
} from './types.ts';
import { safeId } from './security.ts';

export interface WeaknessAnalysis {
  strongTopics: TopicBreakdownItem[];
  developingTopics: TopicBreakdownItem[];
  weakTopics: TopicBreakdownItem[];
  frequentlyMissedConcepts: Array<{ conceptTag: string; misses: number; total: number }>;
  improvementTrend: Array<{
    attemptNumber: number;
    quizTitle: string;
    percentage: number;
    date: string;
  }>;
  narrativeSummary: string;
}

export function analyzeStudentWeaknesses(
  db: DatabaseSchema,
  userId: string
): WeaknessAnalysis {
  const attempts = db.quizAttempts
    .filter((a) => a.userId === userId)
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));

  if (attempts.length === 0) {
    return {
      strongTopics: [],
      developingTopics: [],
      weakTopics: [],
      frequentlyMissedConcepts: [],
      improvementTrend: [],
      narrativeSummary:
        'Attempt your first quiz to unlock personalized strength mapping, weak-topic detection, and targeted revision guidance.',
    };
  }

  const tagTotals = new Map<string, { conceptTag: string; topicId?: string; correct: number; total: number }>();

  for (const attempt of attempts) {
    for (const item of attempt.topicBreakdown) {
      const key = item.conceptTag;
      const existing = tagTotals.get(key) || {
        conceptTag: item.conceptTag,
        topicId: item.topicId,
        correct: 0,
        total: 0,
      };
      existing.correct += item.correct;
      existing.total += item.total;
      if (!existing.topicId && item.topicId) existing.topicId = item.topicId;
      tagTotals.set(key, existing);
    }
  }

  const aggregated: TopicBreakdownItem[] = Array.from(tagTotals.values())
    .map((entry) => ({
      conceptTag: entry.conceptTag,
      topicId: entry.topicId,
      correct: entry.correct,
      total: entry.total,
      percentage: entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0,
    }))
    .sort((a, b) => a.percentage - b.percentage);

  const strongTopics = aggregated.filter((t) => t.percentage >= 75).sort((a, b) => b.percentage - a.percentage);
  const developingTopics = aggregated.filter((t) => t.percentage >= 50 && t.percentage < 75);
  const weakTopics = aggregated.filter((t) => t.percentage < 50);

  const frequentlyMissedConcepts = aggregated
    .map((t) => ({
      conceptTag: t.conceptTag,
      misses: Math.max(0, t.total - t.correct),
      total: t.total,
    }))
    .filter((m) => m.misses > 0)
    .sort((a, b) => b.misses - a.misses)
    .slice(0, 5);

  const quizTitleMap = new Map(db.quizzes.map((q) => [q.id, q.title]));
  const improvementTrend = attempts.map((a, idx) => ({
    attemptNumber: idx + 1,
    quizTitle: quizTitleMap.get(a.quizId) || 'Quiz',
    percentage: a.percentage,
    date: a.submittedAt.slice(0, 10),
  }));

  let narrativeSummary = '';
  if (strongTopics.length > 0 && weakTopics.length > 0) {
    const best = strongTopics[0];
    const weakest = weakTopics[0];
    narrativeSummary = `You scored ${best.percentage}% in ${best.conceptTag} but need more practice in ${weakest.conceptTag} (${weakest.percentage}%). We recommend revising the ${weakest.conceptTag} chapter and attempting another practice quiz.`;
  } else if (weakTopics.length > 0) {
    const list = weakTopics
      .slice(0, 2)
      .map((w) => `${w.conceptTag} (${w.percentage}%)`)
      .join(' and ');
    narrativeSummary = `Your recent assessments show revision opportunities in ${list}. Focus on reviewing the lesson materials and asking the AI Assistant for step-by-step explanations before retaking the quiz.`;
  } else if (developingTopics.length > 0) {
    const topDev = developingTopics[0];
    narrativeSummary = `Solid momentum! You have no critical weak topics, though tightening up ${topDev.conceptTag} (${topDev.percentage}%) will push your mastery above 75%.`;
  } else {
    narrativeSummary = `Outstanding mastery across ${strongTopics.length} tested concepts! Challenge yourself with an Advanced quiz or enroll in your next core subject.`;
  }

  return {
    strongTopics,
    developingTopics,
    weakTopics,
    frequentlyMissedConcepts,
    improvementTrend,
    narrativeSummary,
  };
}

export function buildPersonalizedRecommendations(
  db: DatabaseSchema,
  userId: string
): Recommendation[] {
  const analysis = analyzeStudentWeaknesses(db, userId);
  const enrolledCourseIds = new Set(
    db.enrollments.filter((e) => e.userId === userId).map((e) => e.courseId)
  );
  const completedTopicIds = new Set(
    db.learningProgress
      .filter((p) => p.userId === userId && p.completed)
      .map((p) => p.topicId)
  );
  const now = new Date().toISOString();
  const recs: Recommendation[] = [];

  // 1. High-priority revision for weak topics
  for (const weak of analysis.weakTopics.slice(0, 3)) {
    const topic = db.topics.find(
      (t) =>
        (weak.topicId && t.id === weak.topicId) ||
        t.conceptTag.toLowerCase() === weak.conceptTag.toLowerCase()
    );
    const course = topic ? db.courses.find((c) => c.id === topic.courseId) : undefined;
    const relatedQuiz = topic
      ? db.quizzes.find((q) => q.published && (q.topicId === topic.id || q.courseId === topic.courseId))
      : undefined;

    recs.push({
      id: safeId('rec'),
      userId,
      courseId: course?.id || db.courses[0]?.id || '',
      topicId: topic?.id,
      quizId: relatedQuiz?.id,
      priority: 'high',
      title: `Revise ${weak.conceptTag}`,
      reason: `Your recent quiz accuracy on ${weak.conceptTag} is ${weak.percentage}% (${weak.correct}/${weak.total}). Revising this lesson and retaking a quiz will strengthen weak foundations.`,
      category: 'revision',
      createdAt: now,
    });
  }

  // 2. Next uncompleted topic in enrolled courses
  for (const courseId of enrolledCourseIds) {
    const courseTopics = db.topics
      .filter((t) => t.courseId === courseId)
      .sort((a, b) => a.order - b.order);
    const nextTopic = courseTopics.find((t) => !completedTopicIds.has(t.id));
    if (nextTopic) {
      const course = db.courses.find((c) => c.id === courseId);
      recs.push({
        id: safeId('rec'),
        userId,
        courseId,
        topicId: nextTopic.id,
        priority: recs.length === 0 ? 'high' : 'medium',
        title: `Continue: ${nextTopic.title}`,
        reason: `Next uncompleted topic in ${course?.title || 'your enrolled course'}. Completing it advances your mastery and unlocks the chapter assessment.`,
        category: 'next_topic',
        createdAt: now,
      });
    } else if (courseTopics.length > 0) {
      // Offer a quiz if all topics completed
      const courseQuiz = db.quizzes.find((q) => q.published && q.courseId === courseId);
      const hasPassed =
        courseQuiz &&
        db.quizAttempts.some((a) => a.userId === userId && a.quizId === courseQuiz.id && a.passed);
      if (courseQuiz && !hasPassed) {
        recs.push({
          id: safeId('rec'),
          userId,
          courseId,
          quizId: courseQuiz.id,
          priority: 'medium',
          title: `Attempt ${courseQuiz.title}`,
          reason: 'You completed all lessons in this course. Take the assessment to verify mastery and earn bonus points.',
          category: 'practice_quiz',
          createdAt: now,
        });
      }
    }
  }

  // 3. If no enrollments yet, recommend starting Computer Networks
  if (recs.length === 0) {
    const starterCourse = db.courses.find((c) => c.published);
    if (starterCourse) {
      const firstTopic = db.topics
        .filter((t) => t.courseId === starterCourse.id)
        .sort((a, b) => a.order - b.order)[0];
      recs.push({
        id: safeId('rec'),
        userId,
        courseId: starterCourse.id,
        topicId: firstTopic?.id,
        priority: 'medium',
        title: `Start with ${starterCourse.title}`,
        reason: 'Enroll in a core CS subject to activate adaptive progress tracking, weakness detection, and tailored quiz recommendations.',
        category: 'next_topic',
        createdAt: now,
      });
    }
  }

  return recs.slice(0, 6);
}

export function awardAchievementIfEligible(
  db: DatabaseSchema,
  user: User,
  code: string,
  title: string,
  description: string,
  pointsAwarded: number
): Achievement | null {
  const alreadyHas = db.achievements.some((a) => a.userId === user.id && a.code === code);
  if (alreadyHas) return null;

  const achievement: Achievement = {
    id: safeId('ach'),
    userId: user.id,
    code,
    title,
    description,
    pointsAwarded,
    earnedAt: new Date().toISOString(),
  };
  db.achievements.push(achievement);
  user.points += pointsAwarded;
  db.notifications.push({
    id: safeId('noti'),
    userId: user.id,
    title: `Badge Unlocked: ${title}`,
    message: `${description} (+${pointsAwarded} pts)`,
    type: 'success',
    read: false,
    createdAt: new Date().toISOString(),
  });
  return achievement;
}

export function updateStreak(user: User): void {
  const today = new Date().toISOString().slice(0, 10);
  if (user.lastActiveDate === today) return;

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (user.lastActiveDate === yesterday) {
    user.streak += 1;
    user.points += 10;
  } else {
    user.streak = 1;
  }
  user.lastActiveDate = today;
}

export function computeCourseCompletion(
  db: DatabaseSchema,
  userId: string,
  courseId: string
): { completedTopics: number; totalTopics: number; percentage: number } {
  const topics = db.topics.filter((t) => t.courseId === courseId);
  if (topics.length === 0) return { completedTopics: 0, totalTopics: 0, percentage: 0 };
  const completedIds = new Set(
    db.learningProgress
      .filter((p) => p.userId === userId && p.courseId === courseId && p.completed)
      .map((p) => p.topicId)
  );
  const completedTopics = topics.filter((t) => completedIds.has(t.id)).length;
  return {
    completedTopics,
    totalTopics: topics.length,
    percentage: Math.round((completedTopics / topics.length) * 100),
  };
}

export function getAdminMetrics(db: DatabaseSchema) {
  const students = db.users.filter((u) => u.role === 'student');
  const attempts = db.quizAttempts;
  const avgQuizScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length)
      : 0;

  const coursePopularity = db.courses.map((course) => {
    const enrolled = db.enrollments.filter((e) => e.courseId === course.id).length;
    const courseAttempts = attempts.filter((a) => a.courseId === course.id);
    const avgScore =
      courseAttempts.length > 0
        ? Math.round(courseAttempts.reduce((s, a) => s + a.percentage, 0) / courseAttempts.length)
        : 0;
    return {
      courseId: course.id,
      title: course.title,
      shortTitle: course.title.length > 18 ? `${course.title.slice(0, 16)}…` : course.title,
      category: course.category,
      enrollments: enrolled,
      attempts: courseAttempts.length,
      avgScore,
    };
  });

  const recentActivity = [
    ...attempts.map((a) => {
      const student = students.find((u) => u.id === a.userId);
      const quiz = db.quizzes.find((q) => q.id === a.quizId);
      return {
        id: a.id,
        type: 'quiz' as const,
        userName: student?.name || 'Student',
        isDemo: Boolean(student?.isDemo),
        description: `Scored ${a.percentage}% on ${quiz?.title || 'Quiz'}`,
        timestamp: a.submittedAt,
      };
    }),
    ...db.enrollments.map((e) => {
      const student = students.find((u) => u.id === e.userId);
      const course = db.courses.find((c) => c.id === e.courseId);
      return {
        id: e.id,
        type: 'enrollment' as const,
        userName: student?.name || 'Student',
        isDemo: Boolean(student?.isDemo),
        description: `Enrolled in ${course?.title || 'Course'}`,
        timestamp: e.enrolledAt,
      };
    }),
  ]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 12);

  return {
    totalStudents: students.length,
    demoStudents: students.filter((s) => s.isDemo).length,
    totalCourses: db.courses.length,
    totalTopics: db.topics.length,
    totalQuizzes: db.quizzes.length,
    publishedQuizzes: db.quizzes.filter((q) => q.published).length,
    totalAttempts: attempts.length,
    avgQuizScore,
    coursePopularity,
    recentActivity,
  };
}
