import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
  Video,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Navbar } from '../components/Navbar';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { apiRequest, downloadProtectedFile } from '../lib/api';
import type {
  ChapterDetail,
  CourseCompletion,
  CourseSummary,
  QuizSummary,
  TopicDetail,
} from '../types';

interface CourseDetailResponse {
  course: CourseSummary;
  chapters: ChapterDetail[];
  quizzes: QuizSummary[];
  isEnrolled: boolean;
  completion: CourseCompletion;
}

export function CourseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, refreshUser } = useAuth();

  const [data, setData] = useState<CourseDetailResponse | null>(null);
  const [activeTopicId, setActiveTopicId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState(false);

  const loadCourse = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<CourseDetailResponse>(`/api/courses/${id}`);
      setData(res);
      if (!activeTopicId && res.chapters[0]?.topics[0]) {
        setActiveTopicId(res.chapters[0].topics[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load course.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isAuthenticated]);

  const flatTopics: TopicDetail[] = useMemo(() => {
    if (!data) return [];
    return data.chapters.flatMap((ch) => ch.topics);
  }, [data]);

  const activeIndex = flatTopics.findIndex((t) => t.id === activeTopicId);
  const activeTopic = activeIndex >= 0 ? flatTopics[activeIndex] : flatTopics[0] || null;
  const prevTopic = activeIndex > 0 ? flatTopics[activeIndex - 1] : null;
  const nextTopic =
    activeIndex >= 0 && activeIndex < flatTopics.length - 1 ? flatTopics[activeIndex + 1] : null;

  const handleToggleComplete = async (topicId: string) => {
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }
    setToggling(true);
    try {
      await apiRequest('/api/progress/toggle', {
        method: 'POST',
        body: JSON.stringify({ topicId }),
      });
      await loadCourse();
      await refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update progress.');
    } finally {
      setToggling(false);
    }
  };

  const handleDownload = async (materialId: string, filename: string) => {
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }
    try {
      await downloadProtectedFile(`/api/materials/${materialId}/download`, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const inner = loading ? (
    <div className="h-96 rounded-xl bg-[#0D1B2A] border border-slate-800 animate-pulse" />
  ) : error || !data ? (
    <div className="p-6 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
      {error || 'Course not found.'}
    </div>
  ) : (
    <div className="space-y-6">
      {/* Course banner header */}
      <div className="rounded-2xl overflow-hidden bg-[#0D1B2A] border border-slate-800 grid lg:grid-cols-12">
        <div className="lg:col-span-4 aspect-[4/3] lg:aspect-auto bg-[#07111F]">
          <SafeImage
            src={data.course.thumbnail}
            alt={data.course.title}
            className="w-full h-full object-cover"
            fallbackLabel={data.course.title}
          />
        </div>
        <div className="lg:col-span-8 p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs text-[#38BDF8] mb-2">
              {data.course.category} · {data.course.level} · {data.course.duration}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
              {data.course.title}
            </h2>
            <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">{data.course.description}</p>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#94A3B8]">
              Instructor: <span className="text-[#F8FAFC]">{data.course.instructor}</span>
            </div>
            <div className="flex items-center gap-3 min-w-[180px]">
              <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#38BDF8] rounded-full transition-all"
                  style={{ width: `${data.completion.percentage}%` }}
                />
              </div>
              <span className="text-xs font-mono text-[#F8FAFC] tabular-nums">
                {data.completion.completedTopics}/{data.completion.totalTopics} ({data.completion.percentage}%)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main two-column learning interface */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Curriculum Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="p-4 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-5">
            {data.chapters.map((chapter, cIdx) => (
              <div key={chapter.id}>
                <div className="text-xs font-semibold text-[#94A3B8] mb-2">
                  Chapter {cIdx + 1}: {chapter.title}
                </div>
                <div className="space-y-1">
                  {chapter.topics.map((topic) => {
                    const isSelected = activeTopic?.id === topic.id;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => setActiveTopicId(topic.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-sm flex items-start gap-2.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#2563EB]/20 text-[#38BDF8] border border-[#38BDF8]/30'
                            : 'text-[#CBD5E1] hover:bg-[#11243A] border border-transparent'
                        }`}
                      >
                        {topic.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="font-medium truncate">{topic.title}</div>
                          <div className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                            {topic.estimatedMinutes} min · {topic.difficulty}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Course Assessments */}
          {data.quizzes.length > 0 && (
            <div className="p-4 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-3">
              <div className="text-xs font-semibold text-[#94A3B8]">Course Assessments</div>
              {data.quizzes.map((quiz) => (
                <Link
                  key={quiz.id}
                  to={isAuthenticated ? `/quizzes/${quiz.id}` : '/auth'}
                  className="block p-3.5 rounded-lg bg-[#11243A]/70 border border-slate-800 hover:border-[#2563EB]/60 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-[#F8FAFC]">{quiz.title}</span>
                    <ClipboardCheck className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                    {quiz.questionCount ?? 0} questions · {quiz.durationMinutes} min · {quiz.difficulty}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </aside>

        {/* Active Topic Reading Panel */}
        <section className="lg:col-span-8">
          {activeTopic ? (
            <div className="p-6 sm:p-8 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
                <div>
                  <div className="text-xs text-[#38BDF8] mb-1">
                    {activeTopic.conceptTag} · {activeTopic.difficulty} · {activeTopic.estimatedMinutes} min
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#F8FAFC]">
                    {activeTopic.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">{activeTopic.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={
                      isAuthenticated
                        ? `/assistant?courseId=${data.course.id}&topicId=${activeTopic.id}`
                        : '/auth'
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#38BDF8] bg-[#11243A] hover:bg-[#1E3A5F] border border-[#38BDF8]/30 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Bot className="w-4 h-4" />
                    Ask AI
                  </Link>
                  <button
                    type="button"
                    disabled={toggling}
                    onClick={() => handleToggleComplete(activeTopic.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                      activeTopic.completed
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                        : 'bg-[#2563EB] hover:bg-blue-500 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {activeTopic.completed ? 'Completed' : 'Mark Complete'}
                  </button>
                </div>
              </div>

              {/* Materials list */}
              <div className="space-y-6">
                {activeTopic.materials.length === 0 ? (
                  <p className="text-sm text-[#94A3B8]">
                    Lesson content will appear here once added by an instructor.
                  </p>
                ) : (
                  activeTopic.materials.map((mat) => (
                    <div
                      key={mat.id}
                      className="p-5 rounded-xl bg-[#07111F]/75 border border-slate-800/90 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                          {mat.type === 'video' ? (
                            <Video className="w-4 h-4 text-[#8B5CF6]" />
                          ) : (
                            <FileText className="w-4 h-4 text-[#38BDF8]" />
                          )}
                          <span>{mat.title}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#94A3B8] capitalize">{mat.type}</span>
                          {mat.url && (
                            <a
                              href={mat.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-[#38BDF8] hover:underline"
                            >
                              Open
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {(mat.type === 'pdf' || mat.type === 'resource' || mat.downloadName) && (
                            <button
                              type="button"
                              onClick={() =>
                                handleDownload(mat.id, mat.downloadName || `${mat.title}.txt`)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#F8FAFC] bg-[#11243A] hover:bg-[#1E3A5F] border border-slate-700 rounded-md cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </button>
                          )}
                        </div>
                      </div>

                      {mat.type === 'image' && mat.url ? (
                        <SafeImage
                          src={mat.url}
                          alt={mat.title}
                          className="w-full max-h-96 object-contain rounded-lg bg-[#0D1B2A]"
                          fallbackLabel={mat.title}
                        />
                      ) : null}

                      <div className="text-sm text-[#CBD5E1] leading-relaxed whitespace-pre-wrap font-sans">
                        {mat.content}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Prev / Next navigation */}
              <div className="pt-5 border-t border-slate-800 flex items-center justify-between gap-4">
                {prevTopic ? (
                  <button
                    type="button"
                    onClick={() => setActiveTopicId(prevTopic.id)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#F8FAFC] bg-[#11243A] hover:bg-[#1E3A5F] border border-slate-700 rounded-lg transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Previous: {prevTopic.title}
                  </button>
                ) : (
                  <span />
                )}

                {nextTopic ? (
                  <button
                    type="button"
                    onClick={() => setActiveTopicId(nextTopic.id)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
                  >
                    Next: {nextTopic.title}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : data.quizzes[0] ? (
                  <Link
                    to={isAuthenticated ? `/quizzes/${data.quizzes[0].id}` : '/auth'}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors"
                  >
                    Attempt Course Quiz
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <span />
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-xl bg-[#0D1B2A] border border-slate-800 text-sm text-[#94A3B8]">
              This course does not have any topics yet.
            </div>
          )}
        </section>
      </div>
    </div>
  );

  if (isAuthenticated) {
    return (
      <AppShell
        title={data?.course.title || 'Course Workspace'}
        breadcrumb="Courses / Learning Interface"
        actions={
          <Link
            to="/courses"
            className="text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] whitespace-nowrap"
          >
            All Courses
          </Link>
        }
      >
        {inner}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#07111F] text-[#F8FAFC]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-6 py-10">{inner}</main>
    </div>
  );
}
