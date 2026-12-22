import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { apiRequest } from '../../lib/api';
import type { ChapterDetail, CourseSummary } from '../../types';

export function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [chapters, setChapters] = useState<ChapterDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Course form modal state
  const [editingCourse, setEditingCourse] = useState<CourseSummary | null>(null);
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseForm, setCourseForm] = useState({
    title: '',
    category: 'Systems & Infrastructure',
    level: 'Intermediate' as 'Beginner' | 'Intermediate' | 'Advanced',
    description: '',
    instructor: '',
    duration: '6 Weeks',
  });

  // Chapter, Topic, Material quick forms
  const [chTitle, setChTitle] = useState('');
  const [topicForm, setTopicForm] = useState({
    chapterId: '',
    title: '',
    conceptTag: '',
    summary: '',
    estimatedMinutes: 20,
    difficulty: 'Intermediate' as 'Beginner' | 'Intermediate' | 'Advanced',
  });
  const [matForm, setMatForm] = useState({
    chapterId: '',
    topicId: '',
    title: '',
    type: 'text' as 'text' | 'pdf' | 'video' | 'image' | 'resource',
    content: '',
    url: '',
    downloadName: '',
  });
  const [uploading, setUploading] = useState(false);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ courses: CourseSummary[] }>('/api/courses?all=true');
      setCourses(res.courses);
      if (!selectedCourseId && res.courses[0]) {
        setSelectedCourseId(res.courses[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load courses.');
    } finally {
      setLoading(false);
    }
  };

  const loadCurriculum = async (courseId: string) => {
    if (!courseId) {
      setChapters([]);
      return;
    }
    try {
      const res = await apiRequest<{ chapters: ChapterDetail[] }>(`/api/courses/${courseId}`);
      setChapters(res.chapters);
    } catch {
      setChapters([]);
    }
  };

  useEffect(() => {
    loadCourses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadCurriculum(selectedCourseId);
  }, [selectedCourseId]);

  const openCreateCourse = () => {
    setEditingCourse(null);
    setCourseForm({
      title: '',
      category: 'Systems & Infrastructure',
      level: 'Intermediate',
      description: '',
      instructor: '',
      duration: '6 Weeks',
    });
    setShowCourseForm(true);
  };

  const openEditCourse = (c: CourseSummary) => {
    setEditingCourse(c);
    setCourseForm({
      title: c.title,
      category: c.category,
      level: c.level,
      description: c.description,
      instructor: c.instructor,
      duration: c.duration,
    });
    setShowCourseForm(true);
  };

  const handleSaveCourse = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (editingCourse) {
        await apiRequest(`/api/admin/courses/${editingCourse.id}`, {
          method: 'PATCH',
          body: JSON.stringify(courseForm),
        });
        setNotice('Course updated.');
      } else {
        const res = await apiRequest<{ course: CourseSummary }>('/api/admin/courses', {
          method: 'POST',
          body: JSON.stringify(courseForm),
        });
        setSelectedCourseId(res.course.id);
        setNotice('Course created.');
      }
      setShowCourseForm(false);
      await loadCourses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save course.');
    }
  };

  const handleDeleteCourse = async (id: string) => {
    setError('');
    try {
      await apiRequest(`/api/admin/courses/${id}`, { method: 'DELETE' });
      if (selectedCourseId === id) setSelectedCourseId('');
      setNotice('Course deleted.');
      await loadCourses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete course.');
    }
  };

  const handleAddChapter = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !chTitle.trim()) return;
    setError('');
    try {
      await apiRequest('/api/admin/chapters', {
        method: 'POST',
        body: JSON.stringify({ courseId: selectedCourseId, title: chTitle.trim() }),
      });
      setChTitle('');
      setNotice('Chapter added.');
      await loadCurriculum(selectedCourseId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add chapter.');
    }
  };

  const handleAddTopic = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !topicForm.chapterId) return;
    setError('');
    try {
      await apiRequest('/api/admin/topics', {
        method: 'POST',
        body: JSON.stringify({
          courseId: selectedCourseId,
          ...topicForm,
        }),
      });
      setTopicForm({
        chapterId: topicForm.chapterId,
        title: '',
        conceptTag: '',
        summary: '',
        estimatedMinutes: 20,
        difficulty: 'Intermediate',
      });
      setNotice('Topic added.');
      await loadCurriculum(selectedCourseId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add topic.');
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = String(reader.result || '').split(',')[1] || '';
          const res = await apiRequest<{ url: string; downloadName: string }>(
            '/api/admin/materials/upload',
            {
              method: 'POST',
              body: JSON.stringify({ filename: file.name, contentBase64: base64 }),
            }
          );
          setMatForm((prev) => ({
            ...prev,
            url: res.url,
            downloadName: res.downloadName,
            title: prev.title || file.name,
            type: file.name.endsWith('.pdf') ? 'pdf' : 'resource',
          }));
          setNotice(`Uploaded ${res.downloadName}`);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Upload failed.');
        } finally {
          setUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setUploading(false);
    }
  };

  const handleAddMaterial = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !matForm.chapterId || !matForm.topicId) return;
    setError('');
    try {
      await apiRequest('/api/admin/materials', {
        method: 'POST',
        body: JSON.stringify({
          courseId: selectedCourseId,
          ...matForm,
          url: matForm.url || undefined,
          downloadName: matForm.downloadName || undefined,
        }),
      });
      setMatForm({
        chapterId: matForm.chapterId,
        topicId: matForm.topicId,
        title: '',
        type: 'text',
        content: '',
        url: '',
        downloadName: '',
      });
      setNotice('Learning material saved.');
      await loadCurriculum(selectedCourseId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save material.');
    }
  };

  const allTopicsInSelected = chapters.flatMap((ch) =>
    ch.topics.map((t) => ({ ...t, chapterTitle: ch.title }))
  );

  return (
    <AppShell
      title="Manage Courses & Content"
      breadcrumb="Admin Console / Curriculum"
      actions={
        <button
          type="button"
          onClick={openCreateCourse}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          New Course
        </button>
      }
    >
      <div className="space-y-6">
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

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Course list */}
          <div className="lg:col-span-5 space-y-3">
            <h2 className="font-display text-sm font-semibold text-[#94A3B8]">
              Courses ({courses.length})
            </h2>
            {loading ? (
              <div className="h-48 rounded-xl bg-[#0D1B2A] border border-slate-800 animate-pulse" />
            ) : (
              courses.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedCourseId(c.id)}
                  className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                    selectedCourseId === c.id
                      ? 'bg-[#11243A] border-[#38BDF8]/50'
                      : 'bg-[#0D1B2A] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#F8FAFC] truncate">{c.title}</div>
                      <div className="text-xs text-[#94A3B8] mt-0.5">
                        {c.category} · {c.level} · {c.topicCount ?? 0} topics
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openEditCourse(c)}
                        className="p-1.5 text-[#94A3B8] hover:text-[#38BDF8] rounded-md cursor-pointer"
                        aria-label={`Edit ${c.title}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCourse(c.id)}
                        className="p-1.5 text-[#94A3B8] hover:text-red-400 rounded-md cursor-pointer"
                        aria-label={`Delete ${c.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Curriculum builder for selected course */}
          <div className="lg:col-span-7 space-y-6">
            {!selectedCourseId ? (
              <div className="p-8 rounded-xl bg-[#0D1B2A] border border-dashed border-slate-700 text-sm text-[#94A3B8] text-center">
                Select or create a course to manage chapters, topics, and learning materials.
              </div>
            ) : (
              <>
                <div className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-4">
                  <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                    Chapters &amp; Topics
                  </h3>
                  <div className="space-y-3">
                    {chapters.map((ch) => (
                      <div key={ch.id} className="p-3.5 rounded-lg bg-[#07111F] border border-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#F8FAFC]">{ch.title}</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiRequest(`/api/admin/chapters/${ch.id}`, { method: 'DELETE' });
                              await loadCurriculum(selectedCourseId);
                            }}
                            className="text-xs text-red-400 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="mt-2 space-y-1">
                          {ch.topics.map((t) => (
                            <div
                              key={t.id}
                              className="text-xs text-[#94A3B8] flex items-center justify-between py-1 border-t border-slate-800/60"
                            >
                              <span>
                                {t.title} · {t.conceptTag} ({t.materials.length} materials)
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiRequest(`/api/admin/topics/${t.id}`, { method: 'DELETE' });
                                  await loadCurriculum(selectedCourseId);
                                }}
                                className="text-red-400 hover:underline cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add Chapter */}
                  <form onSubmit={handleAddChapter} className="flex gap-2 pt-2 border-t border-slate-800">
                    <input
                      type="text"
                      required
                      value={chTitle}
                      onChange={(e) => setChTitle(e.target.value)}
                      placeholder="New chapter title…"
                      className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Add Chapter
                    </button>
                  </form>

                  {/* Add Topic */}
                  {chapters.length > 0 && (
                    <form onSubmit={handleAddTopic} className="space-y-2.5 pt-3 border-t border-slate-800">
                      <div className="text-xs font-medium text-[#94A3B8]">Add New Topic</div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        <select
                          required
                          value={topicForm.chapterId}
                          onChange={(e) => setTopicForm((f) => ({ ...f, chapterId: e.target.value }))}
                          className="px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
                        >
                          <option value="">Select chapter…</option>
                          {chapters.map((ch) => (
                            <option key={ch.id} value={ch.id}>
                              {ch.title}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          required
                          value={topicForm.conceptTag}
                          onChange={(e) => setTopicForm((f) => ({ ...f, conceptTag: e.target.value }))}
                          placeholder="Concept tag (e.g. DNS)"
                          className="px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
                        />
                      </div>
                      <input
                        type="text"
                        required
                        value={topicForm.title}
                        onChange={(e) => setTopicForm((f) => ({ ...f, title: e.target.value }))}
                        placeholder="Topic title"
                        className="w-full px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-[#11243A] hover:bg-[#1E3A5F] border border-slate-700 rounded-lg cursor-pointer"
                      >
                        Add Topic
                      </button>
                    </form>
                  )}
                </div>

                {/* Upload / Add Learning Material */}
                {allTopicsInSelected.length > 0 && (
                  <form
                    onSubmit={handleAddMaterial}
                    className="p-5 rounded-xl bg-[#0D1B2A] border border-slate-800 space-y-3"
                  >
                    <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                      Add Learning Material / Upload Resource
                    </h3>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <select
                        required
                        value={matForm.topicId}
                        onChange={(e) => {
                          const found = allTopicsInSelected.find((t) => t.id === e.target.value);
                          setMatForm((f) => ({
                            ...f,
                            topicId: e.target.value,
                            chapterId: found?.chapterId || '',
                          }));
                        }}
                        className="px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
                      >
                        <option value="">Select topic…</option>
                        {allTopicsInSelected.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                      <select
                        value={matForm.type}
                        onChange={(e) =>
                          setMatForm((f) => ({
                            ...f,
                            type: e.target.value as typeof matForm.type,
                          }))
                        }
                        className="px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
                      >
                        <option value="text">Text Lesson</option>
                        <option value="pdf">PDF Document</option>
                        <option value="video">Video Link</option>
                        <option value="image">Image</option>
                        <option value="resource">Downloadable Resource</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      required
                      value={matForm.title}
                      onChange={(e) => setMatForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="Material title"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
                    />
                    <textarea
                      rows={3}
                      required
                      value={matForm.content}
                      onChange={(e) => setMatForm((f) => ({ ...f, content: e.target.value }))}
                      placeholder="Lesson content, notes, or summary…"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        value={matForm.url}
                        onChange={(e) => setMatForm((f) => ({ ...f, url: e.target.value }))}
                        placeholder="Optional https:// link or uploaded file URL"
                        className="flex-1 min-w-[200px] px-3 py-2 text-xs rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#38BDF8] bg-[#11243A] border border-slate-700 rounded-lg cursor-pointer hover:bg-[#1E3A5F]">
                        <Upload className="w-3.5 h-3.5" />
                        {uploading ? 'Uploading…' : 'Upload File'}
                        <input
                          type="file"
                          accept=".pdf,.txt,.md,.png,.jpg,.jpeg"
                          className="hidden"
                          onChange={handleFileUpload}
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg cursor-pointer"
                    >
                      Save Material
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Create / Edit Course Modal */}
      {showCourseForm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCourse}
            className="w-full max-w-lg rounded-2xl bg-[#0D1B2A] border border-slate-700 p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
              {editingCourse ? 'Edit Course' : 'Create New Course'}
            </h3>
            <input
              type="text"
              required
              value={courseForm.title}
              onChange={(e) => setCourseForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Course title"
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={courseForm.category}
                onChange={(e) => setCourseForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="Category"
                className="px-3 py-2 text-sm rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
              />
              <select
                value={courseForm.level}
                onChange={(e) =>
                  setCourseForm((f) => ({
                    ...f,
                    level: e.target.value as 'Beginner' | 'Intermediate' | 'Advanced',
                  }))
                }
                className="px-3 py-2 text-sm rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={courseForm.instructor}
                onChange={(e) => setCourseForm((f) => ({ ...f, instructor: e.target.value }))}
                placeholder="Instructor name"
                className="px-3 py-2 text-sm rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
              />
              <input
                type="text"
                required
                value={courseForm.duration}
                onChange={(e) => setCourseForm((f) => ({ ...f, duration: e.target.value }))}
                placeholder="Duration (e.g. 6 Weeks)"
                className="px-3 py-2 text-sm rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
              />
            </div>
            <textarea
              rows={3}
              required
              minLength={10}
              value={courseForm.description}
              onChange={(e) => setCourseForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Course description…"
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#07111F] border border-slate-700 text-[#F8FAFC]"
            />
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCourseForm(false)}
                className="px-4 py-2 text-xs font-semibold text-[#94A3B8] hover:text-white bg-[#11243A] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg cursor-pointer"
              >
                {editingCourse ? 'Save Changes' : 'Create Course'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
