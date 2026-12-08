import React, { useState } from 'react';
import { BookOpen, Plus, AlertTriangle, CheckCircle2, Trash2, GraduationCap } from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import {
  formatDurationFa,
  formatJalaliNumeric,
  formatTime24Fa,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';
import { JalaliDatePicker } from '../shared/JalaliDatePicker';

export const StudyView: React.FC = () => {
  const {
    state,
    addCourse,
    deleteCourse,
    addChapter,
    updateChapter,
    addStudySession,
    addExam,
    deleteExam,
    addAssignment,
    updateAssignment,
  } = useNexus();

  const today = getTodayISO();
  const [selectedCourseId, setSelectedCourseId] = useState(state.courses[0]?.id || '');
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [instructor, setInstructor] = useState('');
  const [semester, setSemester] = useState('پاییز ۱۴۰۵');

  const [showNewChapter, setShowNewChapter] = useState(false);
  const [chTitle, setChTitle] = useState('');
  const [chSubject, setChSubject] = useState('');
  const [chTopics, setChTopics] = useState('');

  const [sessionMinutes, setSessionMinutes] = useState(60);
  const [sessionChapterId, setSessionChapterId] = useState('');
  const [sessionScore, setSessionScore] = useState(75);
  const [sessionNotes, setSessionNotes] = useState('');

  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(today);
  const [examTime, setExamTime] = useState('09:00');
  const [examSyllabus, setExamSyllabus] = useState('');

  const [asgTitle, setAsgTitle] = useState('');
  const [asgDue, setAsgDue] = useState(today);

  const selectedCourse =
    state.courses.find((c) => c.id === selectedCourseId) || state.courses[0] || null;

  const totalStudyMinutes = state.studySessions.reduce((s, x) => s + x.durationMinutes, 0);
  const allChapters = state.courses.flatMap((c) =>
    c.chapters.map((ch) => ({ ...ch, courseTitle: c.title }))
  );
  const avgStudyCompletion =
    allChapters.length > 0
      ? Math.round(allChapters.reduce((s, c) => s + c.studyCompletion, 0) / allChapters.length)
      : 0;
  const avgMastery =
    allChapters.length > 0
      ? Math.round(allChapters.reduce((s, c) => s + c.masteryLevel, 0) / allChapters.length)
      : 0;

  const weakTopics = allChapters.filter(
    (ch) => ch.masteryLevel < 70 || ch.studyCompletion - ch.masteryLevel >= 20
  );

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim()) return;
    const created = addCourse({
      title: courseTitle.trim(),
      instructor: instructor.trim(),
      semester: semester.trim(),
      color: '#4F46E5',
    });
    setSelectedCourseId(created.id);
    setCourseTitle('');
    setInstructor('');
    setShowNewCourse(false);
  };

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !chTitle.trim()) return;
    addChapter(selectedCourse.id, {
      subjectTitle: chSubject.trim() || 'مبحث اصلی',
      title: chTitle.trim(),
      topics: chTopics
        .split('،')
        .join(',')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      studyCompletion: 0,
      masteryLevel: 0,
      nextReviewDate: today,
      notes: '',
    });
    setChTitle('');
    setChSubject('');
    setChTopics('');
    setShowNewChapter(false);
  };

  const handleLogSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    addStudySession({
      courseId: selectedCourse.id,
      chapterId: sessionChapterId || undefined,
      sessionDate: today,
      durationMinutes: Math.max(10, sessionMinutes),
      selfAssessmentScore: sessionScore,
      notes: sessionNotes.trim(),
    });
    setSessionNotes('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            مدیریت دروس و یادگیری
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            پایش مستقل «پیشرفت مطالعه» در برابر «تسلط واقعی» و برنامه‌ریزی آزمون‌ها
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewCourse((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          <span>افزودن درس جدید</span>
        </button>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">میانگین پیشرفت مطالعه</p>
          <p className="mt-1.5 text-xl font-extrabold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {toPersianDigits(avgStudyCompletion)}٪
          </p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">میانگین تسلط واقعی</p>
          <p className="mt-1.5 text-xl font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {toPersianDigits(avgMastery)}٪
          </p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">مجموع زمان مطالعه ثبت‌شده</p>
          <p className="mt-1.5 text-xl font-extrabold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {formatDurationFa(totalStudyMinutes)}
          </p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">مباحث نیازمند مرور</p>
          <p className="mt-1.5 text-xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
            {toPersianDigits(weakTopics.length)} فصل
          </p>
        </div>
      </div>

      {showNewCourse && (
        <form
          onSubmit={handleAddCourse}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <input
            type="text"
            required
            placeholder="نام درس..."
            value={courseTitle}
            onChange={(e) => setCourseTitle(e.target.value)}
            className="min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
          <input
            type="text"
            placeholder="نام مدرس / منبع"
            value={instructor}
            onChange={(e) => setInstructor(e.target.value)}
            className="min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="نیمسال"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="flex-1 min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white"
            >
              ثبت
            </button>
          </div>
        </form>
      )}

      {/* Course Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {state.courses.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedCourseId(c.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap transition-colors ${
              selectedCourse?.id === c.id
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            {c.title}
          </button>
        ))}
      </div>

      {selectedCourse ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Chapters & Mastery Separation */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    {selectedCourse.title}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {selectedCourse.instructor || 'خودآموز'} · {selectedCourse.semester}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewChapter((s) => !s)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  >
                    + فصل جدید
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCourse(selectedCourse.id)}
                    aria-label="حذف درس"
                    className="p-2 text-zinc-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {showNewChapter && (
                <form
                  onSubmit={handleAddChapter}
                  className="mb-4 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="عنوان فصل..."
                      value={chTitle}
                      onChange={(e) => setChTitle(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                    />
                    <input
                      type="text"
                      placeholder="بخش / سرفصل"
                      value={chSubject}
                      onChange={(e) => setChSubject(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="موضوعات (با ویرگول جدا کنید)"
                    value={chTopics}
                    onChange={(e) => setChTopics(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      className="px-4 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white"
                    >
                      افزودن فصل
                    </button>
                  </div>
                </form>
              )}

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {selectedCourse.chapters.map((ch) => {
                  const hasGap = ch.studyCompletion - ch.masteryLevel >= 20;
                  return (
                    <div key={ch.id} className="py-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                            {ch.title}
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {ch.subjectTitle} · مرور بعدی: {formatJalaliNumeric(ch.nextReviewDate)}
                          </p>
                          {ch.topics.length > 0 && (
                            <p className="text-[11px] text-zinc-400 mt-1">
                              موضوعات: {ch.topics.join(' · ')}
                            </p>
                          )}
                        </div>
                        {hasGap && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 shrink-0">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>نیازمند تمرین تسلط</span>
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-zinc-500">پیشرفت مطالعه (خواندن/دیدن)</span>
                            <span className="font-semibold tabular-nums">
                              {toPersianDigits(ch.studyCompletion)}٪
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={ch.studyCompletion}
                            onChange={(e) =>
                              updateChapter(selectedCourse.id, ch.id, {
                                studyCompletion: Number(e.target.value),
                              })
                            }
                            className="w-full accent-emerald-600"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-zinc-500">تسلط واقعی (درک و حل مسئله)</span>
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                              {toPersianDigits(ch.masteryLevel)}٪
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={ch.masteryLevel}
                            onChange={(e) =>
                              updateChapter(selectedCourse.id, ch.id, {
                                masteryLevel: Number(e.target.value),
                              })
                            }
                            className="w-full accent-indigo-600"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Assignments */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">تکالیف و تمرین‌ها</h3>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="عنوان تکلیف جدید..."
                  value={asgTitle}
                  onChange={(e) => setAsgTitle(e.target.value)}
                  className="flex-1 min-w-[180px] min-h-[38px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                />
                <JalaliDatePicker value={asgDue} onChange={setAsgDue} className="w-40" />
                <button
                  type="button"
                  onClick={() => {
                    if (!asgTitle.trim()) return;
                    addAssignment({
                      courseId: selectedCourse.id,
                      title: asgTitle.trim(),
                      dueDate: asgDue,
                      status: 'pending',
                    });
                    setAsgTitle('');
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                >
                  افزودن
                </button>
              </div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {state.assignments
                  .filter((a) => a.courseId === selectedCourse.id)
                  .map((a) => (
                    <div key={a.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-medium text-zinc-800 dark:text-zinc-200">{a.title}</p>
                        <p className="text-[11px] text-zinc-500 tabular-nums">
                          مهلت: {formatJalaliNumeric(a.dueDate)}
                        </p>
                      </div>
                      <select
                        value={a.status}
                        onChange={(e) =>
                          updateAssignment(a.id, {
                            status: e.target.value as 'pending' | 'in_progress' | 'submitted' | 'graded',
                          })
                        }
                        className="px-2 py-1 rounded bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                      >
                        <option value="pending">در انتظار</option>
                        <option value="in_progress">در حال انجام</option>
                        <option value="submitted">ارسال‌شده</option>
                        <option value="graded">نمره‌داده‌شده</option>
                      </select>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Right Column: Study Session Logger & Exams */}
          <div className="space-y-4">
            <form
              onSubmit={handleLogSession}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold">ثبت جلسه مطالعه و خودارزیابی</h3>
              </div>
              <select
                value={sessionChapterId}
                onChange={(e) => setSessionChapterId(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              >
                <option value="">کل درس (بدون انتخاب فصل خاص)</option>
                {selectedCourse.chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.title}
                  </option>
                ))}
              </select>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  مدت زمان (دقیقه): {toPersianDigits(sessionMinutes)}
                </label>
                <input
                  type="number"
                  min={10}
                  max={480}
                  value={sessionMinutes}
                  onChange={(e) => setSessionMinutes(Number(e.target.value))}
                  className="w-full min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  امتیاز خودارزیابی تسلط: {toPersianDigits(sessionScore)}٪
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={sessionScore}
                  onChange={(e) => setSessionScore(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <textarea
                rows={2}
                placeholder="یادداشت جلسه مطالعه..."
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
              <button
                type="submit"
                className="w-full py-2.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
              >
                ثبت جلسه و به‌روزرسانی تسلط
              </button>
            </form>

            {/* Exams */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold">برنامه آزمون‌ها و آمادگی</h3>
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="عنوان آزمون..."
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                />
                <div className="grid grid-cols-2 gap-2">
                  <JalaliDatePicker value={examDate} onChange={setExamDate} />
                  <input
                    type="time"
                    value={examTime}
                    onChange={(e) => setExamTime(e.target.value)}
                    className="min-h-[42px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                </div>
                <input
                  type="text"
                  placeholder="محدوده منابع آزمون..."
                  value={examSyllabus}
                  onChange={(e) => setExamSyllabus(e.target.value)}
                  className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!examTitle.trim()) return;
                    const courseChapters = selectedCourse.chapters;
                    const readiness =
                      courseChapters.length > 0
                        ? Math.round(
                            courseChapters.reduce((s, c) => s + c.masteryLevel, 0) / courseChapters.length
                          )
                        : 50;
                    addExam({
                      courseId: selectedCourse.id,
                      title: examTitle.trim(),
                      examDate,
                      examTime,
                      syllabus: examSyllabus.trim(),
                      readinessScore: readiness,
                    });
                    setExamTitle('');
                    setExamSyllabus('');
                  }}
                  className="w-full py-2 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                >
                  افزودن آزمون
                </button>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 pt-2">
                {state.exams.map((ex) => (
                  <div key={ex.id} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">{ex.title}</p>
                      <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                        {formatJalaliNumeric(ex.examDate)} · ساعت {formatTime24Fa(ex.examTime)} · آمادگی{' '}
                        {toPersianDigits(ex.readinessScore)}٪
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteExam(ex.id)}
                      className="text-zinc-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-10 text-center">
          <CheckCircle2 className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
          <p className="text-sm text-zinc-500">برای شروع، اولین درس خود را اضافه کنید.</p>
        </div>
      )}
    </div>
  );
};
