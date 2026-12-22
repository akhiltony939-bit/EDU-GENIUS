import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, ClipboardCheck } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { apiRequest } from '../lib/api';
import type { QuizSummary } from '../types';

export function QuizzesPage() {
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ quizzes: QuizSummary[] }>('/api/quizzes')
      .then((res) => setQuizzes(res.quizzes))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load assessments.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell title="Intelligent Assessments" breadcrumb="Assessments / All Quizzes">
      {loading ? (
        <div className="grid md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 rounded-xl bg-[#0D1B2A] border border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="p-5 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      ) : quizzes.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#0D1B2A] border border-dashed border-slate-700 text-center text-sm text-[#94A3B8]">
          No assessments are published yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800 hover:border-slate-700 transition-colors flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8] mb-2">
                <span>
                  {quiz.courseTitle} · {quiz.difficulty}
                  {quiz.isAiGenerated ? ' · AI Generated' : ''}
                </span>
                {quiz.bestScore !== null && quiz.bestScore !== undefined && (
                  <span className="font-mono text-emerald-400 tabular-nums">
                    Best: {quiz.bestScore}%
                  </span>
                )}
              </div>
              <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">{quiz.title}</h2>
              <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed flex-1">
                {quiz.description}
              </p>

              <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 text-xs text-[#94A3B8] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <ClipboardCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
                    {quiz.questionCount ?? 0} questions
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                    {quiz.durationMinutes} min
                  </span>
                </div>
                <Link
                  to={`/quizzes/${quiz.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
                >
                  {quiz.attemptCount && quiz.attemptCount > 0 ? 'Retake Quiz' : 'Start Quiz'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
