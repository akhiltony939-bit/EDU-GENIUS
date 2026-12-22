import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { apiRequest } from '../lib/api';
import type { StudentAnalyticsResponse } from '../types';

export function AnalyticsPage() {
  const [data, setData] = useState<StudentAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<StudentAnalyticsResponse>('/api/analytics/student')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load analytics.'))
      .finally(() => setLoading(false));
  }, []);

  const allTopicData = data
    ? [
        ...data.weaknessAnalysis.weakTopics,
        ...data.weaknessAnalysis.developingTopics,
        ...data.weaknessAnalysis.strongTopics,
      ].sort((a, b) => a.percentage - b.percentage)
    : [];

  return (
    <AppShell
      title="Performance Analytics & Weakness Detection"
      breadcrumb="Analytics / Insights"
    >
      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-[#0D1B2A] border border-slate-800" />
            ))}
          </div>
          <div className="h-72 rounded-xl bg-[#0D1B2A] border border-slate-800" />
        </div>
      ) : error ? (
        <div className="p-5 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      ) : data ? (
        <div className="space-y-8">
          {/* Summary metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="text-xs text-[#94A3B8]">Quizzes Attempted</div>
              <div className="mt-1 font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {data.summary.totalQuizzesAttempted}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="text-xs text-[#94A3B8]">Average Score</div>
              <div className="mt-1 font-display text-3xl font-bold text-[#38BDF8] tabular-nums">
                {data.summary.averageScore}%
              </div>
            </div>
            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="text-xs text-[#94A3B8]">Highest Score</div>
              <div className="mt-1 font-display text-3xl font-bold text-emerald-400 tabular-nums">
                {data.summary.highestScore}%
              </div>
            </div>
            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <div className="text-xs text-[#94A3B8]">Course Completion</div>
              <div className="mt-1 font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {data.summary.overallCompletion}%
              </div>
            </div>
          </div>

          {/* Personalized Weakness Diagnosis */}
          <div className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC] mb-2">
              <TrendingUp className="w-4 h-4 text-[#38BDF8]" />
              Personalized Weakness Analysis
            </div>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {data.weaknessAnalysis.narrativeSummary}
            </p>
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC] mb-1">
                Topic-Wise Mastery
              </h2>
              <p className="text-xs text-[#94A3B8] mb-4">
                Red/Amber indicates revision priority (&lt;50%) · Emerald indicates strong mastery (≥75%)
              </p>
              {allTopicData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-[#94A3B8] border border-dashed border-slate-700 rounded-lg">
                  Complete an assessment to view topic-level accuracy.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={allTopicData} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis type="number" domain={[0, 100]} stroke="#94A3B8" tick={{ fontSize: 11 }} unit="%" />
                      <YAxis
                        type="category"
                        dataKey="conceptTag"
                        width={115}
                        stroke="#94A3B8"
                        tick={{ fontSize: 11 }}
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
                      <Bar dataKey="percentage" name="Accuracy %" radius={[0, 6, 6, 0]}>
                        {allTopicData.map((entry) => (
                          <Cell
                            key={entry.conceptTag}
                            fill={
                              entry.percentage >= 75
                                ? '#10B981'
                                : entry.percentage >= 50
                                ? '#38BDF8'
                                : '#F59E0B'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC] mb-1">
                Learning Improvement Curve
              </h2>
              <p className="text-xs text-[#94A3B8] mb-4">
                Chronological accuracy across all submitted quiz attempts
              </p>
              {data.weaknessAnalysis.improvementTrend.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-[#94A3B8] border border-dashed border-slate-700 rounded-lg">
                  Improvement curve unlocks after your first quiz.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.weaknessAnalysis.improvementTrend}>
                      <defs>
                        <linearGradient id="analyticsFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="date" stroke="#94A3B8" tick={{ fontSize: 11 }} />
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
                      <Area
                        type="monotone"
                        dataKey="percentage"
                        name="Score %"
                        stroke="#8B5CF6"
                        strokeWidth={2}
                        fill="url(#analyticsFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Strong vs Weak Topics */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                Strong Topics (≥75%)
              </div>
              {data.weaknessAnalysis.strongTopics.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No topics above 75% yet.</p>
              ) : (
                data.weaknessAnalysis.strongTopics.map((t) => (
                  <div key={t.conceptTag} className="flex items-center justify-between text-sm py-2 border-b border-slate-800/70 last:border-0">
                    <span className="text-[#F8FAFC]">{t.conceptTag}</span>
                    <span className="font-mono text-emerald-400 tabular-nums">
                      {t.percentage}% ({t.correct}/{t.total})
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-400">
                <AlertTriangle className="w-4 h-4" />
                Topics Requiring Revision (&lt;50%)
              </div>
              {data.weaknessAnalysis.weakTopics.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No critical weak topics detected.</p>
              ) : (
                data.weaknessAnalysis.weakTopics.map((t) => (
                  <div key={t.conceptTag} className="flex items-center justify-between text-sm py-2 border-b border-slate-800/70 last:border-0">
                    <span className="text-[#F8FAFC]">{t.conceptTag}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-amber-400 tabular-nums">
                        {t.percentage}% ({t.correct}/{t.total})
                      </span>
                      <Link
                        to="/assistant"
                        className="text-xs text-[#38BDF8] hover:underline"
                      >
                        Study with AI
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quiz History Table */}
          <div className="rounded-xl bg-[#0D1B2A] border border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">Quiz History</h2>
            </div>
            {data.quizHistory.length === 0 ? (
              <div className="p-8 text-sm text-[#94A3B8] text-center">
                No assessments attempted yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-[#94A3B8] border-b border-slate-800 bg-[#07111F]/50">
                    <tr>
                      <th className="px-6 py-3 font-medium">Assessment</th>
                      <th className="px-6 py-3 font-medium">Course</th>
                      <th className="px-6 py-3 font-medium text-right">Score</th>
                      <th className="px-6 py-3 font-medium text-right">Percentage</th>
                      <th className="px-6 py-3 font-medium">Outcome</th>
                      <th className="px-6 py-3 font-medium text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {data.quizHistory.map((att) => (
                      <tr key={att.id} className="hover:bg-[#11243A]/40">
                        <td className="px-6 py-3.5 font-medium text-[#F8FAFC]">{att.quizTitle}</td>
                        <td className="px-6 py-3.5 text-[#94A3B8]">{att.courseTitle}</td>
                        <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#CBD5E1]">
                          {att.score}/{att.totalQuestions}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#38BDF8]">
                          {att.percentage}%
                        </td>
                        <td className="px-6 py-3.5 text-xs">
                          <span className={att.passed ? 'text-emerald-400' : 'text-amber-400'}>
                            {att.passed ? 'Passed' : 'Needs Review'}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-xs text-[#94A3B8] tabular-nums">
                          {att.submittedAt.slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
