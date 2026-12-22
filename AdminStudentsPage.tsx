import { useEffect, useState } from 'react';
import { AppShell } from '../../components/AppShell';
import { apiRequest } from '../../lib/api';
import type { QuizAttempt, User } from '../../types';

interface StudentRow extends User {
  enrolledCourses: number;
  quizzesAttempted: number;
  avgScore: number;
  weakTopicCount: number;
  topWeakTopic: string | null;
}

export function AdminStudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest<{ students: StudentRow[] }>('/api/admin/students'),
      apiRequest<{ attempts: QuizAttempt[] }>('/api/admin/attempts'),
    ])
      .then(([sRes, aRes]) => {
        setStudents(sRes.students);
        setAttempts(aRes.attempts);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load student records.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="Students & Attempt Monitor"
      breadcrumb="Admin Console / Performance"
    >
      {loading ? (
        <div className="h-72 rounded-xl bg-[#0D1B2A] border border-slate-800 animate-pulse" />
      ) : error ? (
        <div className="p-5 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      ) : (
        <div className="space-y-8">
          <div className="rounded-xl bg-[#0D1B2A] border border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                Registered Students ({students.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-[#94A3B8] border-b border-slate-800 bg-[#07111F]/50">
                  <tr>
                    <th className="px-6 py-3 font-medium">Student</th>
                    <th className="px-6 py-3 font-medium">Department</th>
                    <th className="px-6 py-3 font-medium text-right">Courses</th>
                    <th className="px-6 py-3 font-medium text-right">Attempts</th>
                    <th className="px-6 py-3 font-medium text-right">Avg Score</th>
                    <th className="px-6 py-3 font-medium">Top Weak Topic</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {students.map((s) => (
                    <tr key={s.id} className="hover:bg-[#11243A]/40">
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-[#F8FAFC]">
                          {s.name}
                          {s.isDemo ? ' · Demo' : ''}
                        </div>
                        <div className="text-xs text-[#94A3B8]">{s.email}</div>
                      </td>
                      <td className="px-6 py-3.5 text-[#94A3B8] text-xs">{s.department}</td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#CBD5E1]">
                        {s.enrolledCourses}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#CBD5E1]">
                        {s.quizzesAttempted}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#38BDF8]">
                        {s.avgScore}%
                      </td>
                      <td className="px-6 py-3.5 text-xs">
                        {s.topWeakTopic ? (
                          <span className="text-amber-400">{s.topWeakTopic}</span>
                        ) : (
                          <span className="text-emerald-400">On Track</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl bg-[#0D1B2A] border border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                All Quiz Attempts ({attempts.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-[#94A3B8] border-b border-slate-800 bg-[#07111F]/50">
                  <tr>
                    <th className="px-6 py-3 font-medium">Student</th>
                    <th className="px-6 py-3 font-medium">Assessment</th>
                    <th className="px-6 py-3 font-medium text-right">Score</th>
                    <th className="px-6 py-3 font-medium text-right">Percentage</th>
                    <th className="px-6 py-3 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {attempts.map((a) => (
                    <tr key={a.id} className="hover:bg-[#11243A]/40">
                      <td className="px-6 py-3.5 text-[#F8FAFC]">
                        {a.studentName}
                        {a.isDemo ? <span className="text-xs text-[#94A3B8] ml-1">(Demo)</span> : null}
                      </td>
                      <td className="px-6 py-3.5 text-[#94A3B8]">{a.quizTitle}</td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#CBD5E1]">
                        {a.score}/{a.totalQuestions}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#38BDF8]">
                        {a.percentage}%
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs text-[#94A3B8] tabular-nums">
                        {a.submittedAt.slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
