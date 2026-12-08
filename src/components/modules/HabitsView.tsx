import React, { useState } from 'react';
import { Plus, Flame, Check, Trash2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useNexus } from '../../store/NexusContext';
import {
  PERSIAN_WEEKDAYS_SHORT,
  addDaysISO,
  formatJalaliShortDay,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';
import { calculateHabitStreak, getWeeklyHabitCompletionRate } from '../../utils/analytics';

export const HabitsView: React.FC = () => {
  const { state, addHabit, deleteHabit, toggleHabitLog } = useNexus();
  const today = getTodayISO();

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetFrequency, setTargetFrequency] = useState<'daily' | 'weekly' | 'custom'>('daily');
  const [weeklyTargetCount, setWeeklyTargetCount] = useState(5);
  const [targetDays, setTargetDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [category, setCategory] = useState('سلامت');

  const last14Days = Array.from({ length: 14 }, (_, idx) => addDaysISO(today, -(13 - idx)));

  const trendData = Array.from({ length: 7 }, (_, idx) => {
    const iso = addDaysISO(today, -(6 - idx));
    const completed = state.habits.filter((h) =>
      state.habitLogs.some((l) => l.habitId === h.id && l.logDate === iso && l.completed)
    ).length;
    const rate = state.habits.length > 0 ? Math.round((completed / state.habits.length) * 100) : 0;
    return { label: formatJalaliShortDay(iso), rate };
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addHabit({
      title: title.trim(),
      description: description.trim(),
      targetFrequency,
      targetDays,
      weeklyTargetCount: targetFrequency === 'daily' ? 7 : weeklyTargetCount,
      category,
    });
    setTitle('');
    setDescription('');
    setShowForm(false);
  };

  const toggleTargetDay = (dayIdx: number) => {
    setTargetDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort()
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">ردیاب عادت‌ها</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            پایش پیوستگی، محاسبه رشته‌ها و تحلیل روند پایبندی در تقویم شمسی
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          <span>عادت جدید</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                عنوان عادت
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: مطالعه ۳۰ دقیقه‌ای"
                className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                الگوی تکرار
              </label>
              <select
                value={targetFrequency}
                onChange={(e) => setTargetFrequency(e.target.value as typeof targetFrequency)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              >
                <option value="daily">هدف روزانه</option>
                <option value="weekly">هدف هفتگی</option>
                <option value="custom">روزهای سفارشی هفته</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                دسته‌بندی
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
          </div>

          {targetFrequency !== 'daily' && (
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">تعداد هدف در هفته</label>
                <input
                  type="number"
                  min={1}
                  max={7}
                  value={weeklyTargetCount}
                  onChange={(e) => setWeeklyTargetCount(Number(e.target.value))}
                  className="w-24 min-h-[38px] px-3 py-1 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">روزهای هدف (شنبه تا جمعه)</label>
                <div className="flex gap-1.5">
                  {PERSIAN_WEEKDAYS_SHORT.map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => toggleTargetDay(idx)}
                      className={`w-8 h-8 rounded-lg text-xs font-medium ${
                        targetDays.includes(idx)
                          ? 'bg-indigo-600 text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs rounded-lg text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white"
            >
              ایجاد عادت
            </button>
          </div>
        </form>
      )}

      {/* Habits List with 14-day Jalali Calendar Matrix */}
      <div className="space-y-3">
        {state.habits.map((h) => {
          const streak = calculateHabitStreak(h.id, state);
          const weeklyRate = getWeeklyHabitCompletionRate(h, state);
          const doneToday = state.habitLogs.some(
            (l) => l.habitId === h.id && l.logDate === today && l.completed
          );

          return (
            <div
              key={h.id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleHabitLog(h.id, today)}
                    className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                      doneToday
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-400 hover:border-indigo-500'
                    }`}
                  >
                    <Check className="w-5 h-5" />
                  </button>
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{h.title}</h3>
                    <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                      {h.category} · پیوستگی هفتگی: {toPersianDigits(weeklyRate)}٪
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    <Flame className="w-4 h-4" />
                    <span>{toPersianDigits(streak)} روز متوالی</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteHabit(h.id)}
                    aria-label="حذف عادت"
                    className="p-2 text-zinc-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 14-day interactive Jalali habit calendar */}
              <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                {last14Days.map((iso) => {
                  const completed = state.habitLogs.some(
                    (l) => l.habitId === h.id && l.logDate === iso && l.completed
                  );
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => toggleHabitLog(h.id, iso)}
                      title={formatJalaliShortDay(iso)}
                      className={`py-1.5 rounded-lg text-[10px] tabular-nums border transition-colors ${
                        completed
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-semibold'
                          : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {formatJalaliShortDay(iso).split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Consistency Trend Chart */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-3">
          نرخ پایبندی روزانه عادت‌ها (۷ روز اخیر)
        </h3>
        <div className="h-52 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" opacity={0.4} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717a' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#71717a' }} />
              <Tooltip
                formatter={(val: unknown) => [`${toPersianDigits(Number(val))}٪`, 'پایبندی']}
                contentStyle={{ borderRadius: '10px', fontSize: '12px', direction: 'rtl' }}
              />
              <Bar dataKey="rate" fill="#10B981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
