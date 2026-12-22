import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Navbar } from '../components/Navbar';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { CourseSummary } from '../types';

export function CoursesPage() {
  const { isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadCourses = async (cat: string, q: string) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (cat && cat !== 'All') params.set('category', cat);
      if (q.trim()) params.set('search', q.trim());
      const res = await apiRequest<{ courses: CourseSummary[]; categories: string[] }>(
        `/api/courses?${params.toString()}`
      );
      setCourses(res.courses);
      setCategories(res.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load courses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCourses(category, search);
    }, 150);
    return () => clearTimeout(timer);
  }, [category, search]);

  const handleEnroll = async (courseId: string) => {
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }
    setEnrollingId(courseId);
    try {
      await apiRequest('/api/enrollments', {
        method: 'POST',
        body: JSON.stringify({ courseId }),
      });
      await refreshUser();
      navigate(`/courses/${courseId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enrollment failed.');
    } finally {
      setEnrollingId(null);
    }
  };

  const content = (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses by title or topic…"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-[#0D1B2A] border border-slate-700/80 text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#0D1B2A] text-[#94A3B8] hover:text-white border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-xl bg-[#0D1B2A] border border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="p-12 rounded-xl bg-[#0D1B2A] border border-dashed border-slate-700 text-center">
          <p className="text-sm text-[#94A3B8]">No courses matched your search criteria.</p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setSearch('');
            }}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <article
              key={course.id}
              className="rounded-xl overflow-hidden bg-[#0D1B2A] border border-slate-800 hover:border-slate-700 transition-colors flex flex-col"
            >
              <Link to={`/courses/${course.id}`} className="aspect-[4/3] overflow-hidden bg-[#07111F] block">
                <SafeImage
                  src={course.thumbnail}
                  alt={course.title}
                  className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                  fallbackLabel={course.title}
                />
              </Link>
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs text-[#94A3B8] mb-1.5">
                  {course.category} · {course.level} · {course.duration}
                </div>
                <Link
                  to={`/courses/${course.id}`}
                  className="font-display text-lg font-semibold text-[#F8FAFC] hover:text-[#38BDF8] transition-colors"
                >
                  {course.title}
                </Link>
                <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed line-clamp-2 flex-1">
                  {course.description}
                </p>

                {course.isEnrolled && course.completion && (
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-[#94A3B8] mb-1">
                      <span>Progress</span>
                      <span className="font-mono tabular-nums">{course.completion.percentage}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#38BDF8] rounded-full"
                        style={{ width: `${course.completion.percentage}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
                  <div className="text-xs text-[#94A3B8] tabular-nums">
                    {course.topicCount ?? 0} topics · {course.quizCount ?? 0} quizzes
                  </div>
                  {course.isEnrolled ? (
                    <Link
                      to={`/courses/${course.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#38BDF8] bg-[#11243A] hover:bg-[#1E3A5F] rounded-lg transition-colors whitespace-nowrap"
                    >
                      Continue
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleEnroll(course.id)}
                      disabled={enrollingId === course.id}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {enrollingId === course.id ? 'Enrolling…' : 'Enroll Now'}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );

  if (isAuthenticated) {
    return (
      <AppShell title="Course Catalog" breadcrumb="Learning / Explore Courses">
        {content}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#07111F] text-[#F8FAFC]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8FAFC]">
            Course Catalog
          </h1>
          <p className="text-sm sm:text-base text-[#94A3B8] mt-2">
            Explore structured subjects organized into chapters, lessons, downloadable notes, and quizzes.
          </p>
        </div>
        {content}
      </main>
    </div>
  );
}
