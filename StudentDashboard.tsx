import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  ClipboardCheck,
  Flame,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '../components/AppShell';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { StudentAnalyticsResponse } from '../types';

export function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<StudentAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<StudentAnalyticsResponse>('/api/analytics/student')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'Student'}`}
      breadcrumb="Student Workspace / Overview"
      actions={
        <Link
          to="/assistant"
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
        >
          <Bot className="w-4 h-4" />
          Ask AI Assistant
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-[#0D1B2A] border border-slate-800" />
            ))}
          </div>
          <div className="h-64 rounded-xl bg-[#0D1B2A] border border-slate-800" />
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          {error}
        </div>
      ) : data ? (
        <div className="space-y-8">
          {user?.isDemo && (
            <div className="px-4 py-3 rounded-lg bg-[#11243A] border border-[#38BDF8]/30 text-xs text-[#94A3B8]">
              Viewing clearly labeled <span className="text-[#F8FAFC] font-semibold">Demo Student</span> records. Register a personal student account anytime for fresh progress tracking.
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Enrolled Courses</span>
                <BookOpen className="w-4 h-4 text-[#38BDF8]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {data.summary.enrolledCoursesCount}
              </div>
              <div className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                {data.summary.completedCoursesCount} completed · {data.summary.availableCoursesCount} available
              </div>
            </div>

            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Average Quiz Score</span>
                <ClipboardCheck className="w-4 h-4 text-[#38BDF8]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {data.summary.averageScore}%
              </div>
              <div className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                {data.summary.totalQuizzesAttempted} attempts · Best {data.summary.highestScore}%
              </div>
            </div>

            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Overall Progress</span>
                <TrendingUp className="w-4 h-4 text-[#8B5CF6]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {data.summary.overallCompletion}%
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#38BDF8] rounded-full transition-all"
                  style={{ width: `${data.summary.overallCompletion}%` }}
                />
              </div>
            </div>

            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Points &amp; Streak</span>
                <Flame className="w-4 h-4 text-amber-400" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {data.summary.points}
              </div>
              <div className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                {data.summary.streak} day streak · {data.achievements.length} badges
              </div>
            </div>
          </div>

          {/* Weakness Insight + Performance Chart */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                    Quiz Performance Trend
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    Score progression across your server-graded assessments
                  </p>
                </div>
                <Link
                  to="/analytics"
                  className="text-xs font-medium text-[#38BDF8] hover:underline whitespace-nowrap"
                >
                  Full Analytics
                </Link>
              </div>
              {data.weaknessAnalysis.improvementTrend.length === 0 ? (
                <div className="h-56 flex flex-col items-center justify-center text-center text-sm text-[#94A3B8] border border-dashed border-slate-700 rounded-lg">
                  <p>No quiz attempts recorded yet.</p>
                  <Link
                    to="/quizzes"
                    className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg"
                  >
                    Take First Assessment
                  </Link>
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.weaknessAnalysis.improvementTrend}>
                      <defs>
                        <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis
                        dataKey="date"
                        stroke="#94A3B8"
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        domain={[0, 100]}
                        stroke="#94A3B8"
                        tick={{ fontSize: 11 }}
                        unit="%"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0D1B2A',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="percentage"
                        name="Score"
                        stroke="#38BDF8"
                        strokeWidth={2}
                        fill="url(#scoreFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 p-6 rounded-xl bg-[#0D1B2A] border border-slate-800 flex flex-col">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC] mb-3">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Smart Weakness Summary
              </div>
              <p className="text-sm text-[#CBD5E1] leading-relaxed flex-1">
                {data.weaknessAnalysis.narrativeSummary}
              </p>
              <div className="mt-5 pt-4 border-t border-slate-800 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#94A3B8] block">Strong Concepts (≥75%)</span>
                  <span className="font-mono text-lg font-semibold text-emerald-400 tabular-nums">
                    {data.weaknessAnalysis.strongTopics.length}
                  </span>
                </div>
                <div>
                  <span className="text-[#94A3B8] block">Needs Revision (&lt;50%)</span>
                  <span className="font-mono text-lg font-semibold text-amber-400 tabular-nums">
                    {data.weaknessAnalysis.weakTopics.length}
                  </span>
                </div>
              </div>
              <Link
                to="/analytics"
                className="mt-4 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-[#F8FAFC] bg-[#11243A] hover:bg-[#1E3A5F] border border-slate-700 rounded-lg transition-colors"
              >
                Inspect Weak Topics
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Personalized Learning Path & Continue Learning */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                  Continue Learning
                </h2>
                <Link to="/courses" className="text-xs text-[#38BDF8] hover:underline">
                  Explore All Courses
                </Link>
              </div>
              {data.enrolledCourses.length === 0 ? (
                <div className="p-8 rounded-xl bg-[#0D1B2A] border border-dashed border-slate-700 text-center">
                  <p className="text-sm text-[#94A3B8]">
                    You haven&apos;t enrolled in any courses yet.
                  </p>
                  <Link
                    to="/courses"
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg"
                  >
                    Browse Courses
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.enrolledCourses.map((course) => (
                    <Link
                      key={course.id}
                      to={`/courses/${course.id}`}
                      className="flex flex-col sm:flex-row gap-4 p-4 rounded-xl bg-[#0D1B2A] border border-slate-800 hover:border-[#2563EB]/60 transition-colors"
                    >
                      <div className="w-full sm:w-32 h-24 rounded-lg overflow-hidden shrink-0 bg-[#07111F]">
                        <SafeImage
                          src={course.thumbnail}
                          alt={course.title}
                          className="w-full h-full object-cover"
                          fallbackLabel={course.title}
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <div className="text-xs text-[#94A3B8]">
                          {course.category} · {course.level}
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#F8FAFC] truncate mt-0.5">
                          {course.title}
                        </h3>
                        <div className="mt-3 flex items-center gap-3">
                          <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-[#38BDF8] rounded-full"
                              style={{ width: `${course.completion.percentage}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono text-[#CBD5E1] tabular-nums">
                            {course.completion.percentage}%
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                Recommended Next Steps
              </h2>
              <div className="space-y-3">
                {data.recommendations.map((rec) => (
                  <Link
                    key={rec.id}
                    to={rec.quizId && rec.category === 'practice_quiz' ? `/quizzes/${rec.quizId}` : `/courses/${rec.courseId}`}
                    className="block p-4 rounded-xl bg-[#0D1B2A] border border-slate-800 hover:border-[#38BDF8]/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1">
                      <span
                        className={
                          rec.priority === 'high' ? 'text-amber-400 font-medium' : 'text-[#38BDF8] font-medium'
                        }
                      >
                        {rec.priority === 'high' ? 'High Priority Revision' : 'Recommended Path'}
                      </span>
                      <span className="text-[#94A3B8]">{rec.category.replace('_', ' ')}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#F8FAFC]">{rec.title}</div>
                    <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">{rec.reason}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Activity & Badges */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC] mb-4">
                Recent Learning Activity
              </h2>
              {data.recentActivity.length === 0 ? (
                <p className="text-sm text-[#94A3B8]">Complete a lesson or quiz to populate your timeline.</p>
              ) : (
                <div className="divide-y divide-slate-800/80">
                  {data.recentActivity.slice(0, 6).map((act) => (
                    <div key={act.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#F8FAFC] truncate">{act.title}</div>
                        <div className="text-xs text-[#94A3B8]">{act.detail}</div>
                      </div>
                      <span className="text-xs font-mono text-[#94A3B8] tabular-nums shrink-0">
                        {act.timestamp.slice(0, 10)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 p-6 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                  Achievement Badges
                </h2>
                <Link to="/leaderboard" className="text-xs text-[#38BDF8] hover:underline">
                  Leaderboard
                </Link>
              </div>
              {data.achievements.length === 0 ? (
                <p className="text-sm text-[#94A3B8]">
                  Enroll in a course or finish your first assessment to earn badges.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.achievements.map((ach) => (
                    <div key={ach.id} className="flex items-start gap-3 pb-3 border-b border-slate-800/80 last:border-0 last:pb-0">
                      <Award className="w-5 h-5 text-[#38BDF8] shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[#F8FAFC]">{ach.title}</div>
                        <div className="text-xs text-[#94A3B8]">{ach.description}</div>
                      </div>
                      <span className="text-xs font-mono text-emerald-400 tabular-nums shrink-0">
                        +{ach.pointsAwarded}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
