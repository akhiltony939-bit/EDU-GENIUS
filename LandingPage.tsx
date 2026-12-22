import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  ShieldCheck,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { CourseSummary } from '../types';

interface PublicStats {
  totalCourses: number;
  totalTopics: number;
  totalQuizzes: number;
  totalStudents: number;
  totalAttempts: number;
  aiConfigured: boolean;
}

const DEMO_TESTIMONIALS = [
  {
    name: 'Ananya Sharma',
    role: 'B.E. Computer Science · Semester 6 (Demo Profile)',
    quote:
      'EDU GENIUS spotted that I scored 100% in OSI layers while missing TCP congestion control questions. After revising the targeted chapter, my practice accuracy jumped by 50%.',
  },
  {
    name: 'Rohan Kulkarni',
    role: 'B.Tech Information Technology · Semester 5 (Demo Profile)',
    quote:
      'Having notes, downloadable sheets, quizzes, and step-by-step AI explanations inside one dark workspace eliminated switching across five disconnected sites during finals.',
  },
  {
    name: 'Priya Nair',
    role: 'B.E. Computer Science · Semester 6 (Demo Profile)',
    quote:
      'The hint-only mode in the AI Learning Assistant taught me how to reason through tricky web security questions without giving away the final answer too early.',
  },
];

const SHOWCASE_MODES = [
  {
    label: 'Simple Analogy',
    question: 'Why does TCP use a three-way handshake?',
    answer:
      'Think of it like starting a phone call: you say "Can you hear me?" (SYN), your friend replies "Yes, can you hear me?" (SYN-ACK), and you confirm "Loud and clear" (ACK). Both sides know communication works in both directions before sending real data.',
  },
  {
    label: 'Step-by-Step',
    question: 'How do I normalize a table from 2NF to 3NF?',
    answer:
      'Step 1: List every functional dependency X → Y. Step 2: Find any non-prime attribute that depends on another non-prime attribute (transitive dependency). Step 3: Split the transitive pair into its own table with its determinant as primary key. Step 4: Verify lossless join.',
  },
  {
    label: 'Hint Only',
    question: 'Why can FIFO page replacement cause more faults with more frames?',
    answer:
      'Hint: Compare what happens to the oldest loaded page when you add one extra frame. Does FIFO guarantee that every page held in N frames is also held in N+1 frames?',
  },
];

export function LandingPage() {
  const { isAuthenticated, isAdmin, loginDemoStudent } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [showcaseIdx, setShowcaseIdx] = useState(0);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    apiRequest<PublicStats>('/api/public/stats').then(setStats).catch(() => {});
    apiRequest<{ courses: CourseSummary[] }>('/api/courses')
      .then((res) => setCourses(res.courses.slice(0, 5)))
      .catch(() => {});
  }, []);

  const handleTryDemo = async () => {
    setDemoLoading(true);
    try {
      await loginDemoStudent();
      navigate('/dashboard');
    } catch {
      navigate('/auth');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07111F] text-[#F8FAFC]">
      <Navbar />

      {/* Hero Section — Balanced 2-Column Split */}
      <section className="relative overflow-hidden border-b border-slate-800/70">
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background:
              'radial-gradient(ellipse 70% 50% at 25% 10%, rgba(37, 99, 235, 0.28), transparent 65%), radial-gradient(ellipse 50% 45% at 85% 40%, rgba(56, 189, 248, 0.18), transparent 65%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#38BDF8] mb-4">
                Adaptive Learning Management &amp; Assessment
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-[#F8FAFC] max-w-xl">
                Learn Smarter. Think Bigger. Achieve More.
              </h1>
              <p className="mt-6 text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-xl">
                An integrated learning platform combining structured courses, server-verified assessments,
                smart weakness detection, and an AI study assistant tailored to every student&apos;s pace.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {isAuthenticated ? (
                  <Link
                    to={isAdmin ? '/admin' : '/dashboard'}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Open {isAdmin ? 'Admin Console' : 'Dashboard'}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <Link
                    to="/auth"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Get Started
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#F8FAFC] bg-[#11243A] hover:bg-[#1A3554] border border-slate-700/80 rounded-lg transition-colors whitespace-nowrap"
                >
                  Explore Courses
                </Link>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={handleTryDemo}
                    disabled={demoLoading}
                    className="text-sm font-medium text-[#38BDF8] hover:text-sky-300 underline-offset-4 hover:underline transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {demoLoading ? 'Loading demo…' : 'Try Demo Student'}
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl overflow-hidden border border-slate-800 bg-[#0D1B2A] relative min-h-[280px] lg:min-h-[380px]">
                <SafeImage
                  src="/src/assets/images/hero_edu_genius_1797963455319.jpg"
                  alt="Abstract architectural knowledge graph visualization representing adaptive learning connections"
                  className="w-full h-full object-cover"
                  fallbackLabel="EDU GENIUS Learning Graph"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/70 via-transparent to-transparent" />
              </div>
            </div>
          </div>

          {/* Full-width 4-column Platform Stats Strip */}
          <div className="mt-14 pt-10 border-t border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {stats ? stats.totalCourses : '5'}
              </div>
              <div className="text-sm text-[#94A3B8] mt-1">Core CS Courses</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {stats ? stats.totalTopics : '17'}
              </div>
              <div className="text-sm text-[#94A3B8] mt-1">Structured Learning Topics</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-[#F8FAFC] tabular-nums">
                {stats ? stats.totalQuizzes : '6'}
              </div>
              <div className="text-sm text-[#94A3B8] mt-1">Adaptive Assessments</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-[#38BDF8] tabular-nums">
                {stats ? stats.totalAttempts : '6'}
              </div>
              <div className="text-sm text-[#94A3B8] mt-1">Server-Graded Attempts</div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Section */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#38BDF8] mb-2">Platform Capabilities</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
            Designed to close learning gaps, not just host videos
          </h2>
        </div>

        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Brain,
              title: 'Smart Weakness Detection',
              text: 'Every quiz attempt updates topic-level accuracy so students see strong areas versus concepts needing revision immediately.',
            },
            {
              icon: Bot,
              title: 'AI Learning Assistant',
              text: 'Switch between simple analogies, step-by-step derivations, revision summaries, practice prompts, and hint-only coaching.',
            },
            {
              icon: ClipboardCheck,
              title: 'Secure Quiz Engine',
              text: 'Timed assessments evaluated exclusively on the server so answer keys stay hidden until submission.',
            },
            {
              icon: Compass,
              title: 'Personalized Learning Path',
              text: 'Dynamic next-step recommendations explain exactly why each chapter or practice quiz should come next.',
            },
            {
              icon: BarChart3,
              title: 'Actionable Analytics',
              text: 'Track score improvement curves, concept mastery breakdowns, streaks, and verified achievement points.',
            },
            {
              icon: ShieldCheck,
              title: 'Educator & Admin Console',
              text: 'Manage courses, chapters, uploaded study resources, student performance, and AI-drafted quizzes with role-based control.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800/90 hover:border-slate-700 transition-colors"
              >
                <Icon className="w-5 h-5 text-[#38BDF8] mb-4" strokeWidth={1.75} />
                <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">{feat.title}</h3>
                <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">{feat.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Course Preview Section */}
      <section id="courses" className="border-y border-slate-800/70 bg-[#0D1B2A]/40">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#38BDF8] mb-2">Curriculum Catalog</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
                Structured computer science tracks
              </h2>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:text-sky-300 transition-colors whitespace-nowrap"
            >
              Browse full catalog
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <Link
                key={course.id}
                to={`/courses/${course.id}`}
                className="group rounded-xl overflow-hidden bg-[#11243A]/70 border border-slate-800 hover:border-[#2563EB]/60 transition-colors flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#07111F]">
                  <SafeImage
                    src={course.thumbnail}
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackLabel={course.title}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-[#94A3B8] mb-2">
                    {course.category} · {course.level} · {course.duration}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F8FAFC] group-hover:text-[#38BDF8] transition-colors">
                    {course.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#94A3B8] line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>
                  <div className="mt-auto pt-4 text-xs text-[#94A3B8] flex items-center justify-between border-t border-slate-800/80">
                    <span>{course.instructor}</span>
                    <span className="tabular-nums">{course.topicCount ?? 0} topics</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* AI Showcase Interactive Section */}
      <section id="ai-showcase" className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#8B5CF6] mb-2">Signature Innovation</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
              An AI tutor built to deepen understanding
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              Rather than simply returning final answers, the EDU GENIUS Assistant adapts to how you
              want to learn — using your active lesson context and recent quiz performance.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {SHOWCASE_MODES.map((m, i) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => setShowcaseIdx(i)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    showcaseIdx === i
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#11243A] text-[#94A3B8] hover:text-white border border-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <Link
              to="/assistant"
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:text-sky-300 transition-colors"
            >
              Launch AI Learning Assistant
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="lg:col-span-7">
            <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="text-xs text-[#94A3B8]">
                Preview · {SHOWCASE_MODES[showcaseIdx].label} Mode
              </div>
              <div className="p-4 rounded-xl bg-[#07111F]/80 border border-slate-800 text-sm text-[#F8FAFC]">
                <span className="text-[#94A3B8] block text-xs mb-1">Student Question</span>
                {SHOWCASE_MODES[showcaseIdx].question}
              </div>
              <div className="p-5 rounded-xl bg-[#0D1B2A] border border-[#2563EB]/30 text-sm text-[#F8FAFC] leading-relaxed">
                <span className="text-[#38BDF8] block text-xs font-medium mb-1.5">
                  AI Learning Assistant
                </span>
                {SHOWCASE_MODES[showcaseIdx].answer}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-slate-800/70 bg-[#0D1B2A]/40">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#38BDF8] mb-2">Workflow</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Four clear steps from study to mastery
            </h2>
          </div>

          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { step: '01', title: 'Enroll in Courses', desc: 'Pick structured subjects organized into chapters, topics, notes, and downloadable sheets.' },
              { step: '02', title: 'Learn with AI Support', desc: 'Ask questions directly inside any lesson for analogies, summaries, or guided hints.' },
              { step: '03', title: 'Take Timed Quizzes', desc: 'Complete server-graded MCQs with instant explanations after submission.' },
              { step: '04', title: 'Fix Weak Concepts', desc: 'Follow data-backed revision recommendations to raise your topic mastery above 75%.' },
            ].map((item) => (
              <div key={item.step} className="pt-5 border-t border-slate-700/80">
                <div className="font-mono text-sm font-semibold text-[#38BDF8] tabular-nums mb-3">
                  {item.step}.
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials (Clearly Identified Demo Content) */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#94A3B8] mb-2">
            Sample Student Perspectives · Clearly Labeled Demo Content
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#F8FAFC]">
            Built for measurable student progress
          </h2>
        </div>

        <div className="mt-10 grid md:grid-cols-3 gap-6">
          {DEMO_TESTIMONIALS.map((item) => (
            <blockquote
              key={item.name}
              className="p-6 rounded-xl bg-[#0D1B2A] border border-slate-800 flex flex-col"
            >
              <p className="text-sm text-[#F8FAFC] leading-relaxed flex-1">&ldquo;{item.quote}&rdquo;</p>
              <footer className="mt-5 pt-4 border-t border-slate-800/80">
                <div className="text-sm font-semibold text-[#F8FAFC]">{item.name}</div>
                <div className="text-xs text-[#94A3B8] mt-0.5">{item.role}</div>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* Closing CTA & Footer */}
      <footer className="border-t border-slate-800/80 bg-[#0D1B2A]/60">
        <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="font-display text-lg font-bold text-[#F8FAFC]">EDU GENIUS</div>
            <p className="text-sm text-[#94A3B8] mt-1">
              AI-Powered Adaptive Learning &amp; Intelligent Assessment Platform
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#94A3B8]">
            <Link to="/courses" className="hover:text-[#F8FAFC] transition-colors inline-flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" /> Courses
            </Link>
            <Link to="/leaderboard" className="hover:text-[#F8FAFC] transition-colors inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Leaderboard
            </Link>
            <Link to="/auth" className="hover:text-[#F8FAFC] transition-colors">
              Student &amp; Admin Sign In
            </Link>
          </div>
        </div>
        <div className="border-t border-slate-800/60 py-4 px-6 text-center text-xs text-[#94A3B8]">
          © {new Date().getFullYear()} EDU GENIUS · College Project Exhibition Edition
        </div>
      </footer>
    </div>
  );
}
