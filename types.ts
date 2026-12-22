export type UserRole = 'student' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  bio: string;
  department: string;
  semester: string;
  points: number;
  streak: number;
  lastActiveDate: string;
  isDemo: boolean;
  createdAt: string;
}

export interface CourseCompletion {
  completedTopics: number;
  totalTopics: number;
  percentage: number;
}

export interface CourseSummary {
  id: string;
  title: string;
  slug: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  instructor: string;
  duration: string;
  thumbnail: string;
  published: boolean;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  chapterCount?: number;
  topicCount?: number;
  quizCount?: number;
  enrolledCount?: number;
  isEnrolled?: boolean;
  completion?: CourseCompletion;
}

export interface LearningMaterial {
  id: string;
  courseId: string;
  chapterId: string;
  topicId: string;
  title: string;
  type: 'text' | 'pdf' | 'video' | 'image' | 'resource';
  content: string;
  url?: string;
  downloadName?: string;
  order: number;
}

export interface TopicDetail {
  id: string;
  courseId: string;
  chapterId: string;
  title: string;
  summary: string;
  order: number;
  estimatedMinutes: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  conceptTag: string;
  materials: LearningMaterial[];
  completed: boolean;
}

export interface ChapterDetail {
  id: string;
  courseId: string;
  title: string;
  description: string;
  order: number;
  topics: TopicDetail[];
}

export interface QuizSummary {
  id: string;
  courseId: string;
  courseTitle?: string;
  chapterId?: string;
  topicId?: string;
  title: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  passingPercentage: number;
  published: boolean;
  isAiGenerated: boolean;
  questionCount?: number;
  attemptCount?: number;
  bestScore?: number | null;
  createdAt: string;
}

export interface StudentQuestion {
  id: string;
  quizId: string;
  topicId?: string;
  conceptTag: string;
  prompt: string;
  options: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  order: number;
}

export interface EditableQuestion {
  id?: string;
  topicId?: string;
  conceptTag: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface TopicBreakdownItem {
  conceptTag: string;
  topicId?: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizId: string;
  quizTitle?: string;
  courseId: string;
  courseTitle?: string;
  studentName?: string;
  studentEmail?: string;
  isDemo?: boolean;
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  timeSpentSeconds: number;
  topicBreakdown: TopicBreakdownItem[];
  submittedAt: string;
}

export interface QuizReviewItem {
  questionId: string;
  prompt: string;
  options: string[];
  conceptTag: string;
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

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

export interface Recommendation {
  id: string;
  courseId: string;
  topicId?: string;
  quizId?: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  reason: string;
  category: 'revision' | 'next_topic' | 'practice_quiz';
  createdAt: string;
}

export interface Achievement {
  id: string;
  code: string;
  title: string;
  description: string;
  pointsAwarded: number;
  earnedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  read: boolean;
  createdAt: string;
}

export interface StudentAnalyticsResponse {
  summary: {
    enrolledCoursesCount: number;
    availableCoursesCount: number;
    completedCoursesCount: number;
    overallCompletion: number;
    totalQuizzesAttempted: number;
    averageScore: number;
    highestScore: number;
    points: number;
    streak: number;
  };
  enrolledCourses: Array<CourseSummary & { enrolledAt: string; completion: CourseCompletion }>;
  weaknessAnalysis: WeaknessAnalysis;
  recommendations: Recommendation[];
  achievements: Achievement[];
  recentActivity: Array<{
    id: string;
    type: 'quiz' | 'topic';
    title: string;
    detail: string;
    timestamp: string;
  }>;
  quizHistory: QuizAttempt[];
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  department: string;
  points: number;
  streak: number;
  avgScore: number;
  completedCourses: number;
  badgeCount: number;
  isDemo: boolean;
  isCurrentUser: boolean;
}
