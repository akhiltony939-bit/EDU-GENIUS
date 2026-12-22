import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen, ClipboardCheck, Layers, Users } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { apiRequest } from '../../lib/api';

interface AdminOverviewResponse {
  metrics: {
    totalStudents: number;
    demoStudents: number;
    totalCourses: number;
    totalTopics: number;
    totalQuizzes: number;
    publishedQuizzes: number;
    totalAttempts: number;
    avgQuizScore: number;
    coursePopularity: Array<{
      courseId: string;
      title: string;
      shortTitle: string;
      enrollments: number;
      attempts: number;
      avgScore: number;
    }>;
    recentActivity: Array<{
      id: string;
      type: 'quiz' | 'enrollment';
      userName: string;
      isDemo: boolean;
      description: string;
      timestamp: string;
    }>;
  };
  database: { mode: string; connected: boolean; databaseName: string };
  aiConfigured: boolean;
}

export function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<AdminOverviewResponse>('/api/admin/overview')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load admin metrics.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="Administrator Overview"
      breadcrumb="Admin Console / Dashboard"
      actions={
        <Link
          to="/admin/quizzes"
          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
        >
          AI Quiz Generator
        </Link>
      }
    >
      {loading ? (
        <div className="h-80 rounded-xl bg-[#0D1B2A] border border-slate-800 animate-pulse" />
      ) : error ? (
        <div className="p-5 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      ) : data ? (
        <div className="space-y-8">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Registered Students</span>
                <Users className="w-4 h-4 text-[#38BDF8]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {data.metrics.totalStudents}
              </div>
              <div className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                {data.metrics.demoStudents} demo sample profiles
              </div>
            </div>
            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Courses</span>
                <BookOpen className="w-4 h-4 text-[#38BDF8]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {data.metrics.totalCourses}
              </div>
              <div className="text-xs text-[#94A3B8] mt-1">
                <Link to="/admin/courses" className="text-[#38BDF8] hover:underline">
                  Manage curriculum
                </Link>
              </div>
            </div>
            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Total Topics</span>
                <Layers className="w-4 h-4 text-[#8B5CF6]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {data.metrics.totalTopics}
              </div>
              <div className="text-xs text-[#94A3B8] mt-1">Across all chapters</div>
            </div>
            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Quizzes &amp; Avg Score</span>
                <ClipboardCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {data.metrics.avgQuizScore}%
              </div>
              <div className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                {data.metrics.publishedQuizzes}/{data.metrics.totalQuizzes} published · {data.metrics.totalAttempts} attempts
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC] mb-1">
                Course Popularity
              </h2>
              <p className="text-xs text-[#94A3B8] mb-4">
                Active student enrollments per course
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.metrics.coursePopularity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="shortTitle" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1B2A',
                        borderColor: '#334155',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="enrollments" name="Enrollments" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC] mb-1">
                Average Quiz Score by Course
              </h2>
              <p className="text-xs text-[#94A3B8] mb-4">
                Mean accuracy across submitted attempts
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.metrics.coursePopularity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="shortTitle" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} stroke="#94A3B8" tick={{ fontSize: 11 }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1B2A',
                        borderColor: '#334155',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="avgScore" name="Avg Score %" fill="#38BDF8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Student Activity */}
          <div className="rounded-xl bg-[#0D1B2A] border border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                Recent Student Activity
              </h2>
              <Link to="/admin/students" className="text-xs text-[#38BDF8] hover:underline">
                View All Students
              </Link>
            </div>
            <div className="divide-y divide-slate-800/70">
              {data.metrics.recentActivity.map((act) => (
                <div key={act.id} className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <span className="font-medium text-[#F8FAFC]">{act.userName}</span>
                    {act.isDemo ? <span className="text-xs text-[#94A3B8] ml-1.5">(Demo)</span> : null}
                    <span className="text-[#94A3B8] ml-2">{act.description}</span>
                  </div>
                  <span className="text-xs font-mono text-[#94A3B8] tabular-nums shrink-0">
                    {act.timestamp.slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
