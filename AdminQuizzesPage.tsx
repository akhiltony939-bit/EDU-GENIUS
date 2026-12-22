import { useEffect, useState, type FormEvent } from 'react';
import { Bot, CheckCircle2, Info, Trash2 } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { apiRequest } from '../../lib/api';
import type { CourseSummary, EditableQuestion, QuizSummary } from '../../types';

interface AdminQuizItem extends QuizSummary {
  questions: EditableQuestion[];
}

export function AdminQuizzesPage() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [quizzes, setQuizzes] = useState<AdminQuizItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // AI Generator state
  const [genForm, setGenForm] = useState({
    courseId: '',
    topicTitle: 'TCP Congestion Control',
    difficulty: 'Intermediate' as 'Beginner' | 'Intermediate' | 'Advanced',
    questionCount: 4,
    questionType: 'Conceptual & Scenario-Based MCQ',
  });
  const [generating, setGenerating] = useState(false);
  const [genNotice, setGenNotice] = useState('');
  const [quizTitle, setQuizTitle] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<EditableQuestion[]>([]);
  const [isAiDraft, setIsAiDraft] = useState(false);
  const [savingQuiz, setSavingQuiz] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cRes, qRes] = await Promise.all([
        apiRequest<{ courses: CourseSummary[] }>('/api/courses?all=true'),
        apiRequest<{ quizzes: AdminQuizItem[] }>('/api/admin/quizzes'),
      ]);
      setCourses(cRes.courses);
      if (!genForm.courseId && cRes.courses[0]) {
        setGenForm((f) => ({ ...f, courseId: cRes.courses[0].id }));
      }
      setQuizzes(qRes.quizzes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quizzes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!genForm.courseId) return;
    setGenerating(true);
    setError('');
    setNotice('');
    setGenNotice('');
    try {
      const res = await apiRequest<{
        mode: 'live' | 'demo';
        notice?: string;
        questions: EditableQuestion[];
      }>('/api/admin/ai/generate-quiz', {
        method: 'POST',
        body: JSON.stringify(genForm),
      });
      setDraftQuestions(res.questions);
      setQuizTitle(`${genForm.topicTitle} (${genForm.difficulty})`);
      setIsAiDraft(res.mode === 'live');
      if (res.notice) setGenNotice(res.notice);
      else setNotice(`Generated ${res.questions.length} draft questions. Review and edit before publishing.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const updateDraft = (idx: number, patch: Partial<EditableQuestion>) => {
    setDraftQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const updateDraftOption = (qIdx: number, optIdx: number, value: string) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOpts = [...q.options] as [string, string, string, string];
        nextOpts[optIdx] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const handleSaveQuiz = async (publishNow: boolean) => {
    if (!genForm.courseId || draftQuestions.length === 0 || !quizTitle.trim()) return;
    setSavingQuiz(true);
    setError('');
    try {
      await apiRequest('/api/admin/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          courseId: genForm.courseId,
          title: quizTitle.trim(),
          description: `Generated assessment focused on ${genForm.topicTitle}.`,
          difficulty: genForm.difficulty,
          durationMinutes: Math.max(5, draftQuestions.length * 2),
          passingPercentage: 60,
          published: publishNow,
          isAiGenerated: isAiDraft,
          questions: draftQuestions,
        }),
      });
      setDraftQuestions([]);
      setQuizTitle('');
      setGenNotice('');
      setNotice(publishNow ? 'Quiz approved and published!' : 'Quiz saved as unpublished draft.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save quiz.');
    } finally {
      setSavingQuiz(false);
    }
  };

  const togglePublish = async (quiz: AdminQuizItem) => {
    setError('');
    try {
      await apiRequest(`/api/admin/quizzes/${quiz.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ published: !quiz.published }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update publish status.');
    }
  };

  const deleteQuiz = async (id: string) => {
    setError('');
    try {
      await apiRequest(`/api/admin/quizzes/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete quiz.');
    }
  };

  return (
    <AppShell
      title="Quizzes & AI Quiz Generator"
      breadcrumb="Admin Console / Assessments"
    >
      <div className="space-y-8">
        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}
        {notice && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
            {notice}
          </div>
        )}

        {/* AI Quiz Generator Panel */}
        <section className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-5">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-[#38BDF8]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                AI Quiz Generator
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Draft MCQs automatically, then review, edit options/explanations, and approve before publishing.
              </p>
            </div>
          </div>

          <form onSubmit={handleGenerate} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              required
              value={genForm.courseId}
              onChange={(e) => setGenForm((f) => ({ ...f, courseId: e.target.value }))}
              className="px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={genForm.topicTitle}
              onChange={(e) => setGenForm((f) => ({ ...f, topicTitle: e.target.value }))}
              placeholder="Topic focus"
              className="px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
            />
            <select
              value={genForm.difficulty}
              onChange={(e) =>
                setGenForm((f) => ({
                  ...f,
                  difficulty: e.target.value as 'Beginner' | 'Intermediate' | 'Advanced',
                }))
              }
              className="px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <input
              type="number"
              min={2}
              max={10}
              value={genForm.questionCount}
              onChange={(e) => setGenForm((f) => ({ ...f, questionCount: Number(e.target.value) }))}
              className="px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC] tabular-nums"
            />
            <button
              type="submit"
              disabled={generating}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60"
            >
              {generating ? 'Generating…' : 'Generate Drafts'}
            </button>
          </form>

          {genNotice && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>{genNotice}</span>
            </div>
          )}

          {/* Review & Edit Generated Questions */}
          {draftQuestions.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  className="flex-1 min-w-[240px] px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={savingQuiz}
                    onClick={() => handleSaveQuiz(false)}
                    className="px-4 py-2 text-xs font-semibold text-[#F8FAFC] bg-[#11243A] hover:bg-[#1E3A5F] border border-slate-700 rounded-lg cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    disabled={savingQuiz}
                    onClick={() => handleSaveQuiz(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve &amp; Publish
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {draftQuestions.map((q, qIdx) => (
                  <div
                    key={qIdx}
                    className="p-4 rounded-xl bg-[#07111F] border border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                      <span>Question {qIdx + 1} · {q.conceptTag}</span>
                      <button
                        type="button"
                        onClick={() => setDraftQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                        className="text-red-400 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="text"
                      value={q.prompt}
                      onChange={(e) => updateDraft(qIdx, { prompt: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-[#0D1B2A] border border-slate-700 text-[#F8FAFC]"
                    />
                    <div className="grid sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct_${qIdx}`}
                            checked={q.correctIndex === optIdx}
                            onChange={() => updateDraft(qIdx, { correctIndex: optIdx })}
                            aria-label={`Mark option ${optIdx + 1} correct`}
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => updateDraftOption(qIdx, optIdx, e.target.value)}
                            className="flex-1 px-2.5 py-1.5 text-xs rounded-md bg-[#0D1B2A] border border-slate-700 text-[#F8FAFC]"
                          />
                        </div>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={q.explanation}
                      onChange={(e) => updateDraft(qIdx, { explanation: e.target.value })}
                      placeholder="Explanation shown after submission"
                      className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#0D1B2A] border border-slate-700 text-[#CBD5E1]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Existing Quizzes List */}
        <section className="rounded-xl bg-[#0D1B2A] border border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
              All Assessments ({quizzes.length})
            </h2>
          </div>
          {loading ? (
            <div className="p-8 text-sm text-[#94A3B8]">Loading assessments…</div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {quizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="px-6 py-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#F8FAFC]">{quiz.title}</div>
                    <div className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                      {quiz.courseTitle} · {quiz.difficulty} · {quiz.questions.length} questions
                      {quiz.isAiGenerated ? ' · AI Generated' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePublish(quiz)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                        quiz.published
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-[#11243A] text-[#94A3B8] border border-slate-700'
                      }`}
                    >
                      {quiz.published ? 'Published' : 'Unpublished'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteQuiz(quiz.id)}
                      className="p-2 text-[#94A3B8] hover:text-red-400 cursor-pointer"
                      aria-label={`Delete ${quiz.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
