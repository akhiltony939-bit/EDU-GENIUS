import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type {
  QuizAttempt,
  QuizReviewItem,
  QuizSummary,
  StudentQuestion,
  WeaknessAnalysis,
} from '../types';

interface SubmitResponse {
  attempt: QuizAttempt;
  review: QuizReviewItem[];
  earnedPoints: number;
  totalPoints: number;
  weaknessAnalysis: WeaknessAnalysis;
}

export function QuizTakePage() {
  const { id } = useParams();
  const { refreshUser } = useAuth();

  const [quiz, setQuiz] = useState<QuizSummary | null>(null);
  const [questions, setQuestions] = useState<StudentQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<SubmitResponse | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError('');
    setResult(null);
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSeconds(0);
    apiRequest<{ quiz: QuizSummary; questions: StudentQuestion[] }>(`/api/quizzes/${id}`)
      .then((res) => {
        setQuiz(res.quiz);
        setQuestions(res.questions);
        setSecondsLeft(res.quiz.durationMinutes * 60);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load quiz.'))
      .finally(() => setLoading(false));
  }, [id]);

  // Countdown timer
  useEffect(() => {
    if (loading || !quiz || result || secondsLeft <= 0) return;
    const interval = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(interval);
          handleSubmit(true);
          return 0;
        }
        return s - 1;
      });
      setElapsedSeconds((e) => e + 1);
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, quiz, result]);

  const handleSubmit = async (auto = false) => {
    if (!id || submitting || result) return;
    if (!auto) setConfirmOpen(false);
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<SubmitResponse>(`/api/quizzes/${id}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          answers,
          timeSpentSeconds: elapsedSeconds,
        }),
      });
      setResult(res);
      await refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const answeredCount = Object.keys(answers).length;
  const currentQ = questions[currentIdx];

  return (
    <AppShell
      title={quiz?.title || 'Assessment'}
      breadcrumb="Assessments / Secure Quiz Engine"
      actions={
        !result && quiz ? (
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold tabular-nums ${
              secondsLeft < 60
                ? 'bg-red-500/15 border-red-500/40 text-red-300'
                : 'bg-[#11243A] border-slate-700 text-[#38BDF8]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {formatTime(secondsLeft)}
          </div>
        ) : undefined
      }
    >
      {loading ? (
        <div className="h-80 rounded-xl bg-[#0D1B2A] border border-slate-800 animate-pulse" />
      ) : error && !quiz ? (
        <div className="p-6 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      ) : result ? (
        /* ---------- POST-SUBMISSION RESULT & EXPLANATIONS ---------- */
        <div className="space-y-6">
          <div className="p-6 sm:p-8 rounded-2xl bg-[#0D1B2A] border border-slate-800 grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#38BDF8]">
                <ShieldCheck className="w-4 h-4" />
                Server-Verified Grading Complete
              </div>
              <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">
                {result.attempt.passed ? 'Assessment Passed' : 'Revision Recommended'}
              </h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                {result.weaknessAnalysis.narrativeSummary}
              </p>
              <div className="pt-2 text-xs text-emerald-400 font-medium tabular-nums">
                +{result.earnedPoints} learning points earned · Total: {result.totalPoints} pts
              </div>
            </div>
            <div className="md:col-span-4 flex md:justify-end">
              <div className="p-5 rounded-xl bg-[#07111F] border border-slate-800 text-center min-w-[160px]">
                <div className="font-display text-4xl font-extrabold text-[#38BDF8] tabular-nums">
                  {result.attempt.percentage}%
                </div>
                <div className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                  {result.attempt.score} / {result.attempt.totalQuestions} correct
                </div>
              </div>
            </div>
          </div>

          {/* Topic breakdown */}
          <div className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800">
            <h3 className="font-display text-lg font-semibold text-[#F8FAFC] mb-4">
              Topic-Level Accuracy
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {result.attempt.topicBreakdown.map((tb) => (
                <div key={tb.conceptTag} className="p-4 rounded-lg bg-[#07111F] border border-slate-800">
                  <div className="flex justify-between text-sm font-medium text-[#F8FAFC]">
                    <span>{tb.conceptTag}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        tb.percentage >= 75
                          ? 'text-emerald-400'
                          : tb.percentage >= 50
                          ? 'text-[#38BDF8]'
                          : 'text-amber-400'
                      }`}
                    >
                      {tb.percentage}%
                    </span>
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                    {tb.correct} of {tb.total} correct ·{' '}
                    {tb.percentage >= 75 ? 'Strong' : tb.percentage >= 50 ? 'Developing' : 'Needs Revision'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed answer review */}
          <div className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">
              Question-by-Question Explanations
            </h3>
            {result.review.map((item, idx) => (
              <div
                key={item.questionId}
                className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="text-sm font-semibold text-[#F8FAFC]">
                    {idx + 1}. {item.prompt}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                      item.isCorrect ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {item.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Correct
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" /> Incorrect
                      </>
                    )}
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  {item.options.map((opt, optIdx) => {
                    const isRight = optIdx === item.correctIndex;
                    const isPicked = optIdx === item.selectedIndex;
                    return (
                      <div
                        key={optIdx}
                        className={`p-2.5 rounded-lg border ${
                          isRight
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                            : isPicked && !isRight
                            ? 'bg-red-500/10 border-red-500/40 text-red-200'
                            : 'bg-[#07111F] border-slate-800 text-[#94A3B8]'
                        }`}
                      >
                        {opt}
                        {isRight ? ' (Correct Answer)' : isPicked ? ' (Your Answer)' : ''}
                      </div>
                    );
                  })}
                </div>
                {item.explanation && (
                  <p className="text-xs text-[#CBD5E1] pt-2 border-t border-slate-800/80 leading-relaxed">
                    <strong>Explanation:</strong> {item.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/analytics"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors"
            >
              View Updated Analytics
            </Link>
            <Link
              to="/quizzes"
              className="px-5 py-2.5 text-sm font-semibold text-[#F8FAFC] bg-[#11243A] hover:bg-[#1E3A5F] border border-slate-700 rounded-lg transition-colors"
            >
              Back to Assessments
            </Link>
          </div>
        </div>
      ) : currentQ ? (
        /* ---------- ACTIVE QUIZ INTERFACE ---------- */
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="p-6 sm:p-8 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-6">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="tabular-nums">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span>
                  {currentQ.conceptTag} · {currentQ.difficulty}
                </span>
              </div>

              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F8FAFC] leading-snug">
                {currentQ.prompt}
              </h2>

              <div className="space-y-3">
                {currentQ.options.map((option, optIdx) => {
                  const selected = answers[currentQ.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }))}
                      className={`w-full text-left p-4 rounded-xl border text-sm transition-colors cursor-pointer flex items-center gap-3 ${
                        selected
                          ? 'bg-[#2563EB]/20 border-[#38BDF8] text-[#F8FAFC]'
                          : 'bg-[#07111F] border-slate-800 text-[#CBD5E1] hover:border-slate-600'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md text-xs font-mono font-semibold flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#11243A] text-[#94A3B8]'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-5 border-t border-slate-800 flex items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#F8FAFC] bg-[#11243A] hover:bg-[#1E3A5F] border border-slate-700 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </button>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors cursor-pointer"
                  >
                    Submit Quiz
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Question Navigator</span>
                <span className="font-mono tabular-nums">
                  {answeredCount}/{questions.length} answered
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#38BDF8] rounded-full transition-all"
                  style={{ width: `${(answeredCount / Math.max(1, questions.length)) * 100}%` }}
                />
              </div>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isAnswered = answers[q.id] !== undefined;
                  const isActive = idx === currentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-9 rounded-lg text-xs font-mono font-semibold tabular-nums cursor-pointer transition-colors border ${
                        isActive
                          ? 'border-[#38BDF8] bg-[#2563EB]/30 text-white'
                          : isAnswered
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-800 bg-[#07111F] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={submitting}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Grading…' : 'Review & Submit'}
              </button>
              <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                Answer keys are withheld until submission and evaluated exclusively on the server.
              </p>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Confirm Submit Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0D1B2A] border border-slate-700 p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#F8FAFC]">Submit Assessment?</h3>
            <p className="text-sm text-[#94A3B8]">
              You have answered <span className="text-[#F8FAFC] font-semibold tabular-nums">{answeredCount}</span> of{' '}
              <span className="text-[#F8FAFC] font-semibold tabular-nums">{questions.length}</span> questions.
              {answeredCount < questions.length
                ? ' Unanswered questions will be marked incorrect.'
                : ' Ready for server-side grading?'}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#94A3B8] hover:text-white bg-[#11243A] rounded-lg cursor-pointer"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                onClick={() => handleSubmit(false)}
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg cursor-pointer"
              >
                {submitting ? 'Submitting…' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
