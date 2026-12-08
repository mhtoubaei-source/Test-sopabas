import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import { JalaliDatePicker } from './JalaliDatePicker';
import { getTodayISO, toPersianDigits } from '../../utils/jalali';
import type { GoalHorizon, Priority } from '../../types/nexus';

export type QuickCreateMode = 'task' | 'goal' | 'study' | 'note' | 'event' | null;

interface QuickCreateModalProps {
  mode: QuickCreateMode;
  onClose: () => void;
}

export const QuickCreateModal: React.FC<QuickCreateModalProps> = ({ mode, onClose }) => {
  const { state, addTask, addGoal, addStudySession, addNote, addCalendarEvent } = useNexus();
  const today = getTodayISO();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today);
  const [priority, setPriority] = useState<Priority>('medium');
  const [horizon, setHorizon] = useState<GoalHorizon>('monthly');
  const [minutes, setMinutes] = useState(45);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [courseId, setCourseId] = useState(state.courses[0]?.id || '');
  const [masteryScore, setMasteryScore] = useState(75);
  const [category, setCategory] = useState('عمومی');

  if (!mode) return null;

  const titles: Record<Exclude<QuickCreateMode, null>, string> = {
    task: 'ایجاد وظیفه جدید',
    goal: 'تعریف هدف جدید',
    study: 'ثبت جلسه مطالعه',
    note: 'افزودن یادداشت سریع',
    event: 'ایجاد رویداد در تقویم',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode !== 'study' && !title.trim()) return;

    if (mode === 'task') {
      addTask({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        startDate: today,
        dueDate: date,
        estimatedMinutes: Math.max(5, minutes),
        actualMinutes: 0,
        status: 'todo',
        tags: [],
        notes: '',
        recurrenceRule: 'none',
        subtasks: [],
      });
    } else if (mode === 'goal') {
      addGoal({
        title: title.trim(),
        description: description.trim(),
        horizon,
        category,
        priority,
        startDate: today,
        targetDate: date,
        progress: 0,
        status: 'active',
        notes: '',
        milestones: [],
      });
    } else if (mode === 'study') {
      if (!courseId) return;
      addStudySession({
        courseId,
        sessionDate: date,
        durationMinutes: Math.max(10, minutes),
        selfAssessmentScore: masteryScore,
        notes: description.trim() || 'ثبت سریع جلسه مطالعه',
      });
    } else if (mode === 'note') {
      addNote({
        title: title.trim(),
        content: description.trim() || '',
        category,
        tags: [],
        isPinned: false,
      });
    } else if (mode === 'event') {
      addCalendarEvent({
        title: title.trim(),
        description: description.trim(),
        eventDate: date,
        startTime,
        endTime,
        category,
        recurrenceRule: 'none',
        reminderMinutes: 15,
        isTimeBlock: false,
      });
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">{titles[mode]}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode !== 'study' ? (
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                عنوان
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="عنوان را وارد کنید..."
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                انتخاب درس
              </label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
              >
                {state.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              {mode === 'note' ? 'متن یادداشت (پشتیبانی از مارک‌داون)' : 'توضیحات'}
            </label>
            <textarea
              rows={mode === 'note' ? 5 : 2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="توضیحات تکمیلی..."
              className="w-full px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {mode !== 'note' && (
              <JalaliDatePicker
                label={mode === 'goal' ? 'تاریخ هدف' : mode === 'study' ? 'تاریخ مطالعه' : 'تاریخ سررسید'}
                value={date}
                onChange={setDate}
              />
            )}

            {(mode === 'task' || mode === 'goal') && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  اولویت
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
                >
                  <option value="urgent">فوری</option>
                  <option value="high">بالا</option>
                  <option value="medium">متوسط</option>
                  <option value="low">کم</option>
                </select>
              </div>
            )}

            {mode === 'goal' && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  افق زمانی
                </label>
                <select
                  value={horizon}
                  onChange={(e) => setHorizon(e.target.value as GoalHorizon)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
                >
                  <option value="long_term">بلندمدت</option>
                  <option value="medium_term">میان‌مدت</option>
                  <option value="short_term">کوتاه‌مدت</option>
                  <option value="monthly">ماهانه</option>
                  <option value="weekly">هفتگی</option>
                  <option value="daily">روزانه</option>
                </select>
              </div>
            )}

            {(mode === 'task' || mode === 'study') && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  مدت زمان (دقیقه): {toPersianDigits(minutes)}
                </label>
                <input
                  type="number"
                  min={5}
                  max={600}
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 tabular-nums"
                />
              </div>
            )}

            {mode === 'study' && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  ارزیابی تسلط پس از مطالعه: {toPersianDigits(masteryScore)}٪
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={masteryScore}
                  onChange={(e) => setMasteryScore(Number(e.target.value))}
                  className="w-full accent-indigo-600 mt-2"
                />
              </div>
            )}

            {mode === 'event' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    ساعت شروع (۲۴ ساعته)
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    ساعت پایان (۲۴ ساعته)
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </>
            )}

            {(mode === 'task' || mode === 'goal' || mode === 'note' || mode === 'event') && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  دسته‌بندی
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
            >
              ذخیره
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
