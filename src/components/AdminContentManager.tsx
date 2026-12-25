import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useAfriEarn } from '../context/AfriEarnContext';
import { COUNTRIES, COUNTRY_LIST } from '../utils/coreLogic';
import { ImageUploadField, MediaBanner, VideoUploadField } from './MediaInputs';
import type { CountryCode, CourseItem, CourseLesson, EarnTask, VideoItem } from '../types/afriearn';

const EMPTY_TASK = (): EarnTask => ({
  id: '',
  title: '',
  description: '',
  instructions: '',
  category: 'Daily',
  points: 30,
  dailyLimit: 1,
  minPlan: 'both',
  targetCountry: 'ALL',
  bannerUrl: '',
  bannerFileName: '',
  taskUrl: '',
  active: true,
  expiryDate: '',
  actionLabel: 'Complete Task',
  durationLabel: '2 min',
});

const EMPTY_VIDEO = (): VideoItem => ({
  id: '',
  title: '',
  description: '',
  category: 'Digital Skills',
  durationSeconds: 30,
  watchTimeRequiredSeconds: 15,
  points: 30,
  minPlan: 'both',
  targetCountry: 'ALL',
  summary: '',
  thumbnailTheme: 'green',
  thumbnailUrl: '',
  thumbnailFileName: '',
  videoUrl: '',
  videoFileName: '',
  active: true,
});

const EMPTY_COURSE = (): CourseItem => ({
  id: '',
  title: '',
  category: 'Digital Skills',
  instructor: '',
  description: '',
  priceNGN: 2000,
  prices: { NGN: 2000, KES: 168, GHS: 16, ZAR: 24 },
  bannerUrl: '',
  bannerFileName: '',
  introVideoUrl: '',
  introVideoFileName: '',
  lessons: [],
  published: true,
  featured: false,
  rating: 4.9,
  studentsCount: 0,
  lessonsCount: 0,
  durationHours: 2.0,
  level: 'Beginner',
  theme: 'navy',
  modules: [],
});

const EMPTY_LESSON = (order: number): CourseLesson => ({
  id: `lsn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  title: '',
  description: '',
  videoUrl: '',
  videoFileName: '',
  duration: '10:00',
  freePreview: false,
  order,
});

export function AdminContentManager() {
  const {
    state,
    formatMoney,
    saveTask,
    deleteTask,
    saveVideo,
    deleteVideo,
    saveCourse,
    deleteCourse,
  } = useAfriEarn();

  const [sub, setSub] = useState<'courses' | 'tasks' | 'videos'>('courses');

  // Courses state
  const [courseFormOpen, setCourseFormOpen] = useState(false);
  const [courseDraft, setCourseDraft] = useState<CourseItem>(EMPTY_COURSE());
  const [editingLesson, setEditingLesson] = useState<CourseLesson | null>(null);

  // Tasks state
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [taskDraft, setTaskDraft] = useState<EarnTask>(EMPTY_TASK());

  // Videos state
  const [videoFormOpen, setVideoFormOpen] = useState(false);
  const [videoDraft, setVideoDraft] = useState<VideoItem>(EMPTY_VIDEO());

  const openNewCourse = () => {
    setCourseDraft(EMPTY_COURSE());
    setEditingLesson(null);
    setCourseFormOpen(true);
  };

  const openEditCourse = (c: CourseItem) => {
    const existingLessons: CourseLesson[] =
      c.lessons && c.lessons.length > 0
        ? [...c.lessons].sort((a, b) => a.order - b.order)
        : (c.modules ?? []).map((m, idx) => ({
            id: `lsn-${c.id}-${idx + 1}`,
            title: m,
            description: '',
            videoUrl: '',
            duration: '12:00',
            freePreview: idx === 0,
            order: idx + 1,
          }));
    setCourseDraft({
      ...EMPTY_COURSE(),
      ...c,
      prices: c.prices ?? {
        NGN: c.priceNGN,
        KES: Math.round(c.priceNGN * state.settings.exchangeRates.KES),
        GHS: Number((c.priceNGN * state.settings.exchangeRates.GHS).toFixed(2)),
        ZAR: Number((c.priceNGN * state.settings.exchangeRates.ZAR).toFixed(2)),
      },
      lessons: existingLessons,
      published: c.published !== false,
      featured: Boolean(c.featured),
    });
    setEditingLesson(null);
    setCourseFormOpen(true);
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseDraft.title.trim()) return;
    const sortedLessons = [...(courseDraft.lessons ?? [])]
      .sort((a, b) => a.order - b.order)
      .map((l, idx) => ({ ...l, order: idx + 1 }));
    const ngnPrice = Number(courseDraft.prices?.NGN ?? courseDraft.priceNGN) || 0;
    const saved: CourseItem = {
      ...courseDraft,
      id: courseDraft.id || `crs-${Date.now().toString().slice(-6)}`,
      title: courseDraft.title.trim(),
      instructor: courseDraft.instructor.trim() || 'AfriEarn Faculty',
      category: courseDraft.category?.trim() || 'Digital Skills',
      description: courseDraft.description.trim() || 'Practical digital skills training.',
      priceNGN: ngnPrice,
      prices: {
        NGN: ngnPrice,
        KES: Number(courseDraft.prices?.KES) || Math.round(ngnPrice * state.settings.exchangeRates.KES),
        GHS: Number(courseDraft.prices?.GHS) || Number((ngnPrice * state.settings.exchangeRates.GHS).toFixed(2)),
        ZAR: Number(courseDraft.prices?.ZAR) || Number((ngnPrice * state.settings.exchangeRates.ZAR).toFixed(2)),
      },
      lessons: sortedLessons,
      lessonsCount: sortedLessons.length,
      modules: sortedLessons.map((l) => l.title),
      published: courseDraft.published !== false,
      featured: Boolean(courseDraft.featured),
    };
    saveCourse(saved);
    setCourseFormOpen(false);
    setEditingLesson(null);
  };

  const commitLesson = () => {
    if (!editingLesson || !editingLesson.title.trim()) return;
    const list = [...(courseDraft.lessons ?? [])];
    const idx = list.findIndex((l) => l.id === editingLesson.id);
    if (idx >= 0) list[idx] = editingLesson;
    else list.push(editingLesson);
    const ordered = list.sort((a, b) => a.order - b.order).map((l, i) => ({ ...l, order: i + 1 }));
    setCourseDraft((prev) => ({ ...prev, lessons: ordered }));
    setEditingLesson(null);
  };

  const moveLesson = (index: number, delta: -1 | 1) => {
    const list = [...(courseDraft.lessons ?? [])].sort((a, b) => a.order - b.order);
    const next = index + delta;
    if (next < 0 || next >= list.length) return;
    [list[index], list[next]] = [list[next], list[index]];
    setCourseDraft((prev) => ({
      ...prev,
      lessons: list.map((l, i) => ({ ...l, order: i + 1 })),
    }));
  };

  const removeLesson = (id: string) => {
    const next = (courseDraft.lessons ?? [])
      .filter((l) => l.id !== id)
      .sort((a, b) => a.order - b.order)
      .map((l, i) => ({ ...l, order: i + 1 }));
    setCourseDraft((prev) => ({ ...prev, lessons: next }));
    if (editingLesson?.id === id) setEditingLesson(null);
  };

  // Tasks handlers
  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskDraft.title.trim()) return;
    saveTask({
      ...taskDraft,
      id: taskDraft.id || `tsk-${Date.now().toString().slice(-6)}`,
      title: taskDraft.title.trim(),
      description: taskDraft.description.trim() || 'Verified daily member task.',
      points: Number(taskDraft.points) || 20,
      dailyLimit: Number(taskDraft.dailyLimit) || 1,
      active: taskDraft.active !== false,
    });
    setTaskFormOpen(false);
  };

  // Videos handlers
  const handleSaveVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoDraft.title.trim()) return;
    const reqSec = Math.max(3, Number(videoDraft.watchTimeRequiredSeconds) || 10);
    const durSec = Math.max(reqSec, Number(videoDraft.durationSeconds) || reqSec);
    saveVideo({
      ...videoDraft,
      id: videoDraft.id || `vid-${Date.now().toString().slice(-6)}`,
      title: videoDraft.title.trim(),
      summary: (videoDraft.description || videoDraft.summary || 'Short skill lesson.').trim(),
      description: (videoDraft.description || videoDraft.summary || 'Short skill lesson.').trim(),
      points: Number(videoDraft.points) || 25,
      watchTimeRequiredSeconds: reqSec,
      durationSeconds: durSec,
      active: videoDraft.active !== false,
    });
    setVideoFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white rounded-xl border border-[#132238]/10">
          {(['courses', 'tasks', 'videos'] as const).map((tabId) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setSub(tabId)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize ${
                sub === tabId ? 'bg-[#132238] text-white' : 'text-[#132238]/70 hover:text-[#132238]'
              }`}
            >
              {tabId === 'videos' ? 'Watch Videos' : tabId}
            </button>
          ))}
        </div>

        {sub === 'courses' && !courseFormOpen && (
          <button
            type="button"
            onClick={openNewCourse}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Course
          </button>
        )}
        {sub === 'tasks' && !taskFormOpen && (
          <button
            type="button"
            onClick={() => {
              setTaskDraft(EMPTY_TASK());
              setTaskFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Task
          </button>
        )}
        {sub === 'videos' && !videoFormOpen && (
          <button
            type="button"
            onClick={() => {
              setVideoDraft(EMPTY_VIDEO());
              setVideoFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Video
          </button>
        )}
      </div>

      {/* ================= COURSES ================= */}
      {sub === 'courses' && (
        <div className="space-y-6">
          {courseFormOpen && (
            <form
              onSubmit={handleSaveCourse}
              className="rounded-3xl bg-white p-6 sm:p-7 border border-[#132238]/10 space-y-6 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-[#132238]/8 pb-4">
                <div>
                  <h2 className="font-display font-bold text-lg text-[#132238]">
                    {courseDraft.id ? 'Edit Course' : 'Create New Course'}
                  </h2>
                  <p className="text-xs text-[#101613]/60">
                    Published courses appear inside registered members’ Courses library only.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCourseFormOpen(false)}
                  aria-label="Close course form"
                  className="p-2 rounded-xl bg-[#F7F9F5] text-[#132238]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Course Title</label>
                  <input
                    required
                    value={courseDraft.title}
                    onChange={(e) => setCourseDraft((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Graphic Design with Canva"
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Category</label>
                  <input
                    value={courseDraft.category ?? ''}
                    onChange={(e) => setCourseDraft((p) => ({ ...p, category: e.target.value }))}
                    placeholder="Design, Marketing, Tech..."
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Instructor Name</label>
                  <input
                    value={courseDraft.instructor}
                    onChange={(e) => setCourseDraft((p) => ({ ...p, instructor: e.target.value }))}
                    placeholder="Instructor full name"
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={courseDraft.description}
                    onChange={(e) => setCourseDraft((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Short overview of what members will learn..."
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Multi-currency prices */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {(['NGN', 'KES', 'GHS', 'ZAR'] as const).map((cur) => (
                  <div key={cur}>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Price ({cur})</label>
                    <input
                      type="number"
                      step={cur === 'NGN' || cur === 'KES' ? '1' : '0.1'}
                      value={courseDraft.prices?.[cur] ?? 0}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setCourseDraft((p) => ({
                          ...p,
                          priceNGN: cur === 'NGN' ? val : p.priceNGN,
                          prices: {
                            NGN: cur === 'NGN' ? val : p.prices?.NGN ?? p.priceNGN,
                            KES: cur === 'KES' ? val : p.prices?.KES ?? 0,
                            GHS: cur === 'GHS' ? val : p.prices?.GHS ?? 0,
                            ZAR: cur === 'ZAR' ? val : p.prices?.ZAR ?? 0,
                          },
                        }));
                      }}
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                ))}
              </div>

              {/* Banner & Intro Video */}
              <div className="space-y-5 pt-4 border-t border-[#132238]/8">
                <ImageUploadField
                  label="Course Banner / Thumbnail"
                  value={courseDraft.bannerUrl ?? ''}
                  fileName={courseDraft.bannerFileName}
                  onChange={(url, fileName) =>
                    setCourseDraft((p) => ({ ...p, bannerUrl: url, bannerFileName: fileName }))
                  }
                />
                <VideoUploadField
                  label="Course Intro Video"
                  value={courseDraft.introVideoUrl ?? ''}
                  fileName={courseDraft.introVideoFileName}
                  onChange={(url, fileName) =>
                    setCourseDraft((p) => ({ ...p, introVideoUrl: url, introVideoFileName: fileName }))
                  }
                />
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCourseDraft((p) => ({ ...p, published: !(p.published !== false) }))}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    courseDraft.published !== false
                      ? 'bg-[#00A651]/10 border-[#00A651]/40 text-[#006B34]'
                      : 'bg-[#F7F9F5] border-[#132238]/15 text-[#132238]/70'
                  }`}
                >
                  {courseDraft.published !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {courseDraft.published !== false ? 'Published' : 'Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => setCourseDraft((p) => ({ ...p, featured: !p.featured }))}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    courseDraft.featured
                      ? 'bg-[#FFD400]/25 border-[#FF8A00]/40 text-[#132238]'
                      : 'bg-[#F7F9F5] border-[#132238]/15 text-[#132238]/70'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${courseDraft.featured ? 'fill-[#FF8A00] text-[#FF8A00]' : ''}`} />
                  {courseDraft.featured ? 'Featured Course' : 'Standard Listing'}
                </button>
              </div>

              {/* Lessons Manager */}
              <div className="pt-5 border-t border-[#132238]/8 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-sm text-[#132238]">
                      Course Lessons ({(courseDraft.lessons ?? []).length})
                    </h3>
                    <p className="text-[11px] text-[#101613]/60">
                      Add, edit, delete, reorder lessons, and toggle Free Preview access.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingLesson(EMPTY_LESSON((courseDraft.lessons ?? []).length + 1))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#132238] text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Lesson
                  </button>
                </div>

                {editingLesson && (
                  <div className="rounded-2xl bg-[#F7F9F5] border border-[#132238]/12 p-4 space-y-3">
                    <div className="grid sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#132238] mb-1">Lesson Title</label>
                        <input
                          value={editingLesson.title}
                          onChange={(e) => setEditingLesson({ ...editingLesson, title: e.target.value })}
                          placeholder="Lesson title"
                          className="w-full rounded-xl border border-[#132238]/15 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#132238] mb-1">Duration</label>
                        <input
                          value={editingLesson.duration}
                          onChange={(e) => setEditingLesson({ ...editingLesson, duration: e.target.value })}
                          placeholder="e.g. 12:30"
                          className="w-full rounded-xl border border-[#132238]/15 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#132238] mb-1">Order #</label>
                        <input
                          type="number"
                          min={1}
                          value={editingLesson.order}
                          onChange={(e) => setEditingLesson({ ...editingLesson, order: Number(e.target.value) || 1 })}
                          className="w-full rounded-xl border border-[#132238]/15 bg-white px-3 py-2 text-xs tabular-nums"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#132238] mb-1">Description</label>
                      <input
                        value={editingLesson.description}
                        onChange={(e) => setEditingLesson({ ...editingLesson, description: e.target.value })}
                        placeholder="Brief lesson summary"
                        className="w-full rounded-xl border border-[#132238]/15 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <VideoUploadField
                      label="Lesson Video (YouTube, Vimeo, MP4 link, or upload)"
                      value={editingLesson.videoUrl}
                      fileName={editingLesson.videoFileName}
                      onChange={(url, fileName) =>
                        setEditingLesson({ ...editingLesson, videoUrl: url, videoFileName: fileName })
                      }
                      compact
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#132238] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingLesson.freePreview}
                          onChange={(e) => setEditingLesson({ ...editingLesson, freePreview: e.target.checked })}
                          className="rounded accent-[#00A651]"
                        />
                        Free Preview (playable before purchase)
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingLesson(null)}
                          className="px-3.5 py-1.5 rounded-lg bg-white border border-[#132238]/15 text-xs font-semibold text-[#132238]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={commitLesson}
                          className="px-4 py-1.5 rounded-lg bg-[#00A651] text-white text-xs font-semibold"
                        >
                          Save Lesson
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {[...(courseDraft.lessons ?? [])]
                    .sort((a, b) => a.order - b.order)
                    .map((lsn, idx, arr) => (
                      <div
                        key={lsn.id}
                        className="rounded-xl border border-[#132238]/10 bg-white px-4 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#132238] truncate">
                            {idx + 1}. {lsn.title}{' '}
                            {lsn.freePreview ? (
                              <span className="ml-1.5 text-[10px] font-bold text-[#00A651]">FREE PREVIEW</span>
                            ) : (
                              <Lock className="inline w-3 h-3 ml-1 text-[#132238]/40" />
                            )}
                          </p>
                          <p className="text-[11px] text-[#101613]/55 truncate">
                            {lsn.duration} · {lsn.videoUrl ? (lsn.videoFileName || 'Video attached') : 'No video yet'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveLesson(idx, -1)}
                            aria-label="Move lesson up"
                            className="p-1.5 rounded-lg hover:bg-[#F7F9F5] disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === arr.length - 1}
                            onClick={() => moveLesson(idx, 1)}
                            aria-label="Move lesson down"
                            className="p-1.5 rounded-lg hover:bg-[#F7F9F5] disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingLesson(lsn)}
                            aria-label="Edit lesson"
                            className="p-1.5 rounded-lg text-[#132238] hover:bg-[#F7F9F5]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeLesson(lsn.id)}
                            aria-label="Delete lesson"
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  {(courseDraft.lessons ?? []).length === 0 && (
                    <p className="text-xs text-[#101613]/50 py-2">No lessons added yet.</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#132238]/8">
                <button
                  type="button"
                  onClick={() => setCourseFormOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-[#F7F9F5] text-[#132238] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold"
                >
                  Save Course
                </button>
              </div>
            </form>
          )}

          {/* Courses Table */}
          <div className="rounded-3xl bg-white p-6 border border-[#132238]/8 overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[740px]">
              <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">Course</th>
                  <th className="py-2.5 pr-4 font-semibold">Category</th>
                  <th className="py-2.5 pr-4 font-semibold">Price</th>
                  <th className="py-2.5 pr-4 font-semibold">Lessons</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132238]/6">
                {state.courses.map((c) => {
                  const published = c.published !== false;
                  const count = c.lessons?.length ?? c.lessonsCount;
                  return (
                    <tr key={c.id}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <MediaBanner
                            src={c.bannerUrl}
                            alt={c.title}
                            className="w-16 h-10 rounded-lg shrink-0"
                            fallbackClass="from-[#132238] to-[#00A651]"
                          />
                          <div>
                            <p className="font-semibold text-[#132238]">{c.title}</p>
                            <p className="text-[11px] text-[#101613]/55">{c.instructor}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">{c.category || 'General'}</td>
                      <td className="py-3 pr-4 font-bold tabular-nums">{formatMoney(c.priceNGN)}</td>
                      <td className="py-3 pr-4 tabular-nums">{count}</td>
                      <td className="py-3 pr-4">
                        <span className={`font-semibold ${published ? 'text-[#00A651]' : 'text-[#FF8A00]'}`}>
                          {published ? 'Published' : 'Draft'}
                        </span>
                        {c.featured && <span className="ml-1.5 text-[10px] font-bold text-[#132238]">· Featured</span>}
                      </td>
                      <td className="py-3 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditCourse(c)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F7F9F5] hover:bg-[#132238] hover:text-white text-[#132238] font-semibold transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCourse(c.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TASKS ================= */}
      {sub === 'tasks' && (
        <div className="space-y-6">
          {taskFormOpen && (
            <form
              onSubmit={handleSaveTask}
              className="rounded-3xl bg-white p-6 sm:p-7 border border-[#132238]/10 space-y-5 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-[#132238]/8 pb-4">
                <h2 className="font-display font-bold text-lg text-[#132238]">
                  {taskDraft.id ? 'Edit Task' : 'Create New Task'}
                </h2>
                <button
                  type="button"
                  onClick={() => setTaskFormOpen(false)}
                  aria-label="Close task form"
                  className="p-2 rounded-xl bg-[#F7F9F5] text-[#132238]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Task Title</label>
                  <input
                    required
                    value={taskDraft.title}
                    onChange={(e) => setTaskDraft((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Share weekly tip on WhatsApp"
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Category</label>
                  <select
                    value={taskDraft.category}
                    onChange={(e) => setTaskDraft((p) => ({ ...p, category: e.target.value as EarnTask['category'] }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Social">Social</option>
                    <option value="Video">Video</option>
                  </select>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Description</label>
                  <input
                    value={taskDraft.description}
                    onChange={(e) => setTaskDraft((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Short card summary"
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Instructions</label>
                  <textarea
                    rows={2}
                    value={taskDraft.instructions ?? ''}
                    onChange={(e) => setTaskDraft((p) => ({ ...p, instructions: e.target.value }))}
                    placeholder="Step-by-step instructions for completing this task"
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Reward Points</label>
                  <input
                    type="number"
                    value={taskDraft.points}
                    onChange={(e) => setTaskDraft((p) => ({ ...p, points: Number(e.target.value) || 0 }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Daily Limit</label>
                  <input
                    type="number"
                    min={1}
                    value={taskDraft.dailyLimit ?? 1}
                    onChange={(e) => setTaskDraft((p) => ({ ...p, dailyLimit: Number(e.target.value) || 1 }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Plan Eligibility</label>
                  <select
                    value={taskDraft.minPlan}
                    onChange={(e) => setTaskDraft((p) => ({ ...p, minPlan: e.target.value as EarnTask['minPlan'] }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm"
                  >
                    <option value="both">Both (Starter & Pro)</option>
                    <option value="starter">Starter</option>
                    <option value="pro">Pro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Country</label>
                  <select
                    value={taskDraft.targetCountry ?? 'ALL'}
                    onChange={(e) => setTaskDraft((p) => ({ ...p, targetCountry: e.target.value as CountryCode | 'ALL' }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm"
                  >
                    <option value="ALL">All Countries</option>
                    {COUNTRY_LIST.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Task Link URL</label>
                  <input
                    type="url"
                    value={taskDraft.taskUrl ?? ''}
                    onChange={(e) => setTaskDraft((p) => ({ ...p, taskUrl: e.target.value }))}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={taskDraft.expiryDate ?? ''}
                    onChange={(e) => setTaskDraft((p) => ({ ...p, expiryDate: e.target.value }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <ImageUploadField
                label="Task Banner Image"
                value={taskDraft.bannerUrl ?? ''}
                fileName={taskDraft.bannerFileName}
                onChange={(url, fileName) => setTaskDraft((p) => ({ ...p, bannerUrl: url, bannerFileName: fileName }))}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#132238]/8">
                <button
                  type="button"
                  onClick={() => setTaskDraft((p) => ({ ...p, active: !(p.active !== false) }))}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border ${
                    taskDraft.active !== false
                      ? 'bg-[#00A651]/10 border-[#00A651]/40 text-[#006B34]'
                      : 'bg-[#F7F9F5] border-[#132238]/15 text-[#132238]/70'
                  }`}
                >
                  {taskDraft.active !== false ? 'Active' : 'Inactive'}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTaskFormOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-[#F7F9F5] text-[#132238] text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold"
                  >
                    Save Task
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Tasks Table */}
          <div className="rounded-3xl bg-white p-6 border border-[#132238]/8 overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[740px]">
              <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">Task</th>
                  <th className="py-2.5 pr-4 font-semibold">Category</th>
                  <th className="py-2.5 pr-4 font-semibold">Reward</th>
                  <th className="py-2.5 pr-4 font-semibold">Country / Plan</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132238]/6">
                {state.tasks.map((t) => {
                  const active = t.active !== false;
                  return (
                    <tr key={t.id}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <MediaBanner
                            src={t.bannerUrl}
                            alt={t.title}
                            className="w-16 h-10 rounded-lg shrink-0"
                            fallbackClass="from-[#00A651] to-[#132238]"
                          />
                          <div>
                            <p className="font-semibold text-[#132238]">{t.title}</p>
                            <p className="text-[11px] text-[#101613]/55">
                              Limit {t.dailyLimit ?? 1}/day{t.expiryDate ? ` · Exp ${t.expiryDate}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">{t.category}</td>
                      <td className="py-3 pr-4 font-bold text-[#FF8A00] tabular-nums">+{t.points} pts</td>
                      <td className="py-3 pr-4 capitalize">
                        {t.targetCountry && t.targetCountry !== 'ALL' ? COUNTRIES[t.targetCountry].code : 'All'} · {t.minPlan}
                      </td>
                      <td className={`py-3 pr-4 font-semibold ${active ? 'text-[#00A651]' : 'text-[#FF8A00]'}`}>
                        {active ? 'Active' : 'Inactive'}
                      </td>
                      <td className="py-3 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setTaskDraft({ ...EMPTY_TASK(), ...t, active: t.active !== false });
                            setTaskFormOpen(true);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F7F9F5] hover:bg-[#132238] hover:text-white text-[#132238] font-semibold transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTask(t.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= WATCH VIDEOS ================= */}
      {sub === 'videos' && (
        <div className="space-y-6">
          {videoFormOpen && (
            <form
              onSubmit={handleSaveVideo}
              className="rounded-3xl bg-white p-6 sm:p-7 border border-[#132238]/10 space-y-5 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-[#132238]/8 pb-4">
                <h2 className="font-display font-bold text-lg text-[#132238]">
                  {videoDraft.id ? 'Edit Watch Video' : 'Create New Watch Video'}
                </h2>
                <button
                  type="button"
                  onClick={() => setVideoFormOpen(false)}
                  aria-label="Close video form"
                  className="p-2 rounded-xl bg-[#F7F9F5] text-[#132238]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Video Title</label>
                  <input
                    required
                    value={videoDraft.title}
                    onChange={(e) => setVideoDraft((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. How to Price Freelance Projects"
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Category</label>
                  <input
                    value={videoDraft.category}
                    onChange={(e) => setVideoDraft((p) => ({ ...p, category: e.target.value }))}
                    placeholder="Digital Skills"
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={videoDraft.description ?? videoDraft.summary}
                    onChange={(e) => setVideoDraft((p) => ({ ...p, description: e.target.value, summary: e.target.value }))}
                    placeholder="What members learn by watching this video..."
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Reward Points</label>
                  <input
                    type="number"
                    value={videoDraft.points}
                    onChange={(e) => setVideoDraft((p) => ({ ...p, points: Number(e.target.value) || 0 }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Duration (seconds)</label>
                  <input
                    type="number"
                    min={3}
                    value={videoDraft.durationSeconds}
                    onChange={(e) => setVideoDraft((p) => ({ ...p, durationSeconds: Number(e.target.value) || 10 }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Required Watch Time (sec)</label>
                  <input
                    type="number"
                    min={3}
                    value={videoDraft.watchTimeRequiredSeconds ?? videoDraft.durationSeconds}
                    onChange={(e) => setVideoDraft((p) => ({ ...p, watchTimeRequiredSeconds: Number(e.target.value) || 5 }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Plan</label>
                  <select
                    value={videoDraft.minPlan}
                    onChange={(e) => setVideoDraft((p) => ({ ...p, minPlan: e.target.value as VideoItem['minPlan'] }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm"
                  >
                    <option value="both">Both (Starter & Pro)</option>
                    <option value="starter">Starter</option>
                    <option value="pro">Pro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238] mb-1">Country</label>
                  <select
                    value={videoDraft.targetCountry ?? 'ALL'}
                    onChange={(e) => setVideoDraft((p) => ({ ...p, targetCountry: e.target.value as CountryCode | 'ALL' }))}
                    className="w-full rounded-xl border border-[#132238]/15 px-3.5 py-2 text-sm"
                  >
                    <option value="ALL">All Countries</option>
                    {COUNTRY_LIST.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-5 pt-3 border-t border-[#132238]/8">
                <ImageUploadField
                  label="Video Banner / Thumbnail"
                  value={videoDraft.thumbnailUrl ?? ''}
                  fileName={videoDraft.thumbnailFileName}
                  onChange={(url, fileName) =>
                    setVideoDraft((p) => ({ ...p, thumbnailUrl: url, thumbnailFileName: fileName }))
                  }
                />
                <VideoUploadField
                  label="Video to Watch"
                  value={videoDraft.videoUrl ?? ''}
                  fileName={videoDraft.videoFileName}
                  onChange={(url, fileName) =>
                    setVideoDraft((p) => ({ ...p, videoUrl: url, videoFileName: fileName }))
                  }
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#132238]/8">
                <button
                  type="button"
                  onClick={() => setVideoDraft((p) => ({ ...p, active: !(p.active !== false) }))}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border ${
                    videoDraft.active !== false
                      ? 'bg-[#00A651]/10 border-[#00A651]/40 text-[#006B34]'
                      : 'bg-[#F7F9F5] border-[#132238]/15 text-[#132238]/70'
                  }`}
                >
                  {videoDraft.active !== false ? 'Active' : 'Inactive'}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setVideoFormOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-[#F7F9F5] text-[#132238] text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold"
                  >
                    Save Video
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Videos Table */}
          <div className="rounded-3xl bg-white p-6 border border-[#132238]/8 overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[740px]">
              <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">Video</th>
                  <th className="py-2.5 pr-4 font-semibold">Reward</th>
                  <th className="py-2.5 pr-4 font-semibold">Watch Req.</th>
                  <th className="py-2.5 pr-4 font-semibold">Country / Plan</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132238]/6">
                {state.videos.map((v) => {
                  const active = v.active !== false;
                  const req = v.watchTimeRequiredSeconds ?? v.durationSeconds;
                  return (
                    <tr key={v.id}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <MediaBanner
                            src={v.thumbnailUrl}
                            alt={v.title}
                            className="w-16 h-10 rounded-lg shrink-0"
                            fallbackClass="from-[#FF8A00] to-[#132238]"
                          />
                          <div>
                            <p className="font-semibold text-[#132238]">{v.title}</p>
                            <p className="text-[11px] text-[#101613]/55">
                              {v.videoUrl ? (v.videoFileName || 'Video linked') : 'Timer lesson'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-bold text-[#FF8A00] tabular-nums">+{v.points} pts</td>
                      <td className="py-3 pr-4 tabular-nums">{req}s</td>
                      <td className="py-3 pr-4 capitalize">
                        {v.targetCountry && v.targetCountry !== 'ALL' ? COUNTRIES[v.targetCountry].code : 'All'} · {v.minPlan}
                      </td>
                      <td className={`py-3 pr-4 font-semibold ${active ? 'text-[#00A651]' : 'text-[#FF8A00]'}`}>
                        {active ? 'Active' : 'Inactive'}
                      </td>
                      <td className="py-3 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setVideoDraft({
                              ...EMPTY_VIDEO(),
                              ...v,
                              description: v.description ?? v.summary,
                              watchTimeRequiredSeconds: v.watchTimeRequiredSeconds ?? v.durationSeconds,
                              active: v.active !== false,
                            });
                            setVideoFormOpen(true);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F7F9F5] hover:bg-[#132238] hover:text-white text-[#132238] font-semibold transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteVideo(v.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
