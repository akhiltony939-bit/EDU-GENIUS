import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Bot, Info, Send } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { apiRequest } from '../lib/api';
import type { ChapterDetail, CourseSummary } from '../types';

type AssistantMode =
  | 'ask'
  | 'simple'
  | 'step_by_step'
  | 'summarize'
  | 'practice'
  | 'hint'
  | 'recommend';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  mode?: AssistantMode;
  text: string;
  aiMode?: 'live' | 'demo';
  notice?: string;
  suggestions?: string[];
}

const MODES: Array<{ id: AssistantMode; label: string; placeholder: string }> = [
  { id: 'ask', label: 'Ask Question', placeholder: 'Ask anything about your current topic…' },
  { id: 'simple', label: 'Explain Simply', placeholder: 'Which concept should I explain with an analogy?' },
  { id: 'step_by_step', label: 'Step-by-Step', placeholder: 'Which mechanism or derivation should I break down?' },
  { id: 'summarize', label: 'Summarize Notes', placeholder: 'Ask for a concise exam revision summary…' },
  { id: 'practice', label: 'Practice Questions', placeholder: 'Generate 3 practice questions for…' },
  { id: 'hint', label: 'Hint Only', placeholder: 'Paste a tricky question to get a hint without the answer…' },
  { id: 'recommend', label: 'Recommend Topics', placeholder: 'What should I study next based on my scores?' },
];

export function AssistantPage() {
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState(searchParams.get('courseId') || '');
  const [topics, setTopics] = useState<Array<{ id: string; title: string }>>([]);
  const [selectedTopicId, setSelectedTopicId] = useState(searchParams.get('topicId') || '');
  const [mode, setMode] = useState<AssistantMode>('ask');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ configured: boolean; model: string } | null>(null);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    apiRequest<{ courses: CourseSummary[] }>('/api/courses')
      .then((res) => setCourses(res.courses))
      .catch(() => {});
    apiRequest<{ configured: boolean; model: string }>('/api/ai/status')
      .then(setAiStatus)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedCourseId) {
      setTopics([]);
      setSelectedTopicId('');
      return;
    }
    apiRequest<{ chapters: ChapterDetail[] }>(`/api/courses/${selectedCourseId}`)
      .then((res) => {
        const list = res.chapters.flatMap((c) => c.topics.map((t) => ({ id: t.id, title: t.title })));
        setTopics(list);
      })
      .catch(() => setTopics([]));
  }, [selectedCourseId]);

  const activeModeMeta = MODES.find((m) => m.id === mode) || MODES[0];

  const sendPrompt = async (promptText: string, overrideMode?: AssistantMode) => {
    const chosenMode = overrideMode || mode;
    const trimmed = promptText.trim();
    if (!trimmed) return;
    setError('');
    setSending(true);
    const userMsg: Message = {
      id: `u_${Date.now()}`,
      role: 'user',
      mode: chosenMode,
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    try {
      const res = await apiRequest<{
        mode: 'live' | 'demo';
        model: string;
        notice?: string;
        reply: string;
        followUpSuggestions: string[];
      }>('/api/ai/assistant', {
        method: 'POST',
        body: JSON.stringify({
          mode: chosenMode,
          prompt: trimmed,
          courseId: selectedCourseId || undefined,
          topicId: selectedTopicId || undefined,
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          mode: chosenMode,
          text: res.reply,
          aiMode: res.mode,
          notice: res.notice,
          suggestions: res.followUpSuggestions,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get assistant response.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <AppShell
      title="AI Genius Learning Assistant"
      breadcrumb="AI Study Coach / Interactive Tutor"
    >
      <div className="space-y-5">
        {aiStatus && !aiStatus.configured && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <span>
              <strong>Demo Mode Active:</strong> No server-side <code>GEMINI_API_KEY</code> is
              currently configured. Responses below are clearly labeled sample guidance so you can
              demonstrate the interface without pretending a live AI response was generated.
            </span>
          </div>
        )}

        {/* Context & Mode Controls */}
        <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Course Context (Optional)
              </label>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#07111F] border border-slate-700/80 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
              >
                <option value="">All Courses (General)</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Topic Focus (Optional)
              </label>
              <select
                value={selectedTopicId}
                onChange={(e) => setSelectedTopicId(e.target.value)}
                disabled={!selectedCourseId}
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#07111F] border border-slate-700/80 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8] disabled:opacity-50"
              >
                <option value="">Entire Course</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  mode === m.id
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#11243A] text-[#94A3B8] hover:text-white border border-slate-800'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation Window */}
        <div className="rounded-xl bg-[#0D1B2A] border border-slate-800 flex flex-col min-h-[420px]">
          <div className="flex-1 p-5 sm:p-6 space-y-4 overflow-y-auto max-h-[520px]">
            {messages.length === 0 ? (
              <div className="py-12 text-center space-y-4">
                <Bot className="w-10 h-10 text-[#38BDF8] mx-auto" strokeWidth={1.5} />
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                    How can I help you learn today?
                  </h2>
                  <p className="text-sm text-[#94A3B8] mt-1 max-w-md mx-auto">
                    Pick a study mode above or try a quick prompt below. Responses automatically
                    reference your selected lesson notes and recent weak quiz concepts.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  {[
                    'Explain TCP three-way handshake simply',
                    'Walk through 2NF to BCNF step by step',
                    'Give me 3 practice questions on CPU scheduling',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => sendPrompt(sample)}
                      className="px-3.5 py-2 text-xs text-[#CBD5E1] bg-[#11243A] hover:bg-[#1E3A5F] border border-slate-700/70 rounded-lg transition-colors cursor-pointer"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-3xl rounded-xl p-4 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#07111F] border border-slate-800 text-[#E2E8F0]'
                    }`}
                  >
                    <div className="text-[11px] opacity-75 mb-1.5 font-medium">
                      {msg.role === 'user'
                        ? `You · ${MODES.find((m) => m.id === msg.mode)?.label || 'Question'}`
                        : msg.aiMode === 'demo'
                        ? 'AI Assistant · Demo Mode (No API Key Configured)'
                        : 'AI Assistant · Live Gemini Response'}
                    </div>
                    {msg.notice && (
                      <div className="mb-2.5 p-2 rounded-md bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                        {msg.notice}
                      </div>
                    )}
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                    {msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap gap-2">
                        {msg.suggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => sendPrompt(s, 'ask')}
                            className="text-xs px-2.5 py-1 rounded-md bg-[#11243A] hover:bg-[#1E3A5F] text-[#38BDF8] cursor-pointer"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="text-xs text-[#38BDF8] px-2">Thinking through your explanation…</div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-slate-800 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={activeModeMeta.placeholder}
              disabled={sending}
              className="flex-1 px-4 py-2.5 text-sm rounded-lg bg-[#07111F] border border-slate-700/80 text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
