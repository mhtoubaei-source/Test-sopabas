import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, Circle, RefreshCw, Clock, ArrowLeft } from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import {
  PERSIAN_WEEKDAYS,
  formatDurationFa,
  formatJalaliLong,
  formatJalaliNumeric,
  formatTime24Fa,
  getJalaliWeekDays,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';
import { PRIORITY_LABELS } from '../../types/nexus';

export const PlannerView: React.FC = () => {
  const {
    state,
    setTaskStatus,
    updateTask,
    addCalendarEvent,
    rescheduleOverdueTasksToToday,
    addAIActionLog,
  } = useNexus();
  const today = getTodayISO();
  const [selectedDay, setSelectedDay] = useState(today);
  const [planTab, setPlanTab] = useState<'daily' | 'weekly'>('daily');
  const [timePick, setTimePick] = useState<Record<string, string>>({});

  const weekDays = getJalaliWeekDays(today);

  const dayTasks = state.tasks.filter((t) => t.dueDate === selectedDay && t.status !== 'cancelled');
  const overdueTasks = state.tasks.filter(
    (t) => t.dueDate && t.dueDate < today && t.status !== 'completed' && t.status !== 'cancelled'
  );

  // Planned vs Actual metrics for selectedDay (or whole week in weekly mode)
  const scopeTasks =
    planTab === 'daily'
      ? dayTasks
      : state.tasks.filter(
          (t) =>
            t.dueDate &&
            weekDays.some((d) => d.iso === t.dueDate) &&
            t.status !== 'cancelled'
        );

  const plannedMinutes = scopeTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);
  const actualMinutes = scopeTasks.reduce((sum, t) => sum + t.actualMinutes, 0);
  const completedCount = scopeTasks.filter((t) => t.status === 'completed').length;
  const completionRate =
    scopeTasks.length > 0 ? Math.round((completedCount / scopeTasks.length) * 100) : 0;
  const deviationMinutes = actualMinutes - plannedMinutes;

  const handleAllocateTime = (taskId: string, title: string, estMinutes: number) => {
    const start = timePick[taskId] || '16:00';
    const [h, m] = start.split(':').map(Number);
    const totalEnd = h * 60 + m + estMinutes;
    const endTime = `${String(Math.min(23, Math.floor(totalEnd / 60))).padStart(2, '0')}:${String(
      totalEnd % 60
    ).padStart(2, '0')}`;

    updateTask(taskId, { dueDate: selectedDay, scheduledStartTime: start });
    addCalendarEvent({
      taskId,
      title: `بلوک کار: ${title}`,
      description: 'تخصیص یافته از برنامه‌ریز روزانه',
      eventDate: selectedDay,
      startTime: start,
      endTime,
      category: 'برنامه‌ریزی',
      recurrenceRule: 'none',
      reminderMinutes: 10,
      isTimeBlock: true,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            برنامه‌ریز روزانه و هفتگی
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
            {formatJalaliLong(selectedDay)} · مقایسه برنامه پیش‌بینی‌شده با عملکرد واقعی
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg">
            <button
              type="button"
              onClick={() => setPlanTab('daily')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                planTab === 'daily'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              نمای روزانه
            </button>
            <button
              type="button"
              onClick={() => setPlanTab('weekly')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                planTab === 'weekly'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              نمای هفتگی
            </button>
          </div>

          {overdueTasks.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const moved = rescheduleOverdueTasksToToday();
                addAIActionLog({
                  subsystem: 'planner',
                  actionTitle: 'انتقال وظایف معوقه به امروز',
                  details: `${toPersianDigits(moved)} وظیفه معوقه به برنامه امروز منتقل شد.`,
                  automated: false,
                });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-amber-600 text-white hover:bg-amber-700"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>انتقال {toPersianDigits(overdueTasks.length)} معوقه به امروز</span>
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Jalali Week Selector */}
      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((d) => {
          const isSelected = d.iso === selectedDay;
          return (
            <button
              key={d.iso}
              type="button"
              onClick={() => setSelectedDay(d.iso)}
              className={`p-2.5 rounded-xl border text-center transition-colors ${
                isSelected
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
              }`}
            >
              <p className={`text-[11px] ${isSelected ? 'text-indigo-100' : 'text-zinc-500'}`}>
                {PERSIAN_WEEKDAYS[d.weekdayIndex]}
              </p>
              <p className="text-sm font-bold tabular-nums mt-0.5">{toPersianDigits(d.jDay)}</p>
            </button>
          );
        })}
      </div>

      {/* Planned vs Actual Comparison Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">زمان برنامه‌ریزی‌شده</p>
          <p className="mt-1.5 text-lg font-extrabold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {formatDurationFa(plannedMinutes)}
          </p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">زمان واقعی صرف‌شده</p>
          <p className="mt-1.5 text-lg font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {formatDurationFa(actualMinutes)}
          </p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">نرخ تکمیل برنامه</p>
          <p className="mt-1.5 text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {toPersianDigits(completionRate)}٪
          </p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">انحراف زمانی (واقعی - برنامه)</p>
          <p
            className={`mt-1.5 text-lg font-extrabold tabular-nums ${
              deviationMinutes > 15
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-zinc-900 dark:text-zinc-100'
            }`}
          >
            {deviationMinutes >= 0 ? '+' : '-'}
            {formatDurationFa(Math.abs(deviationMinutes))}
          </p>
        </div>
      </div>

      {planTab === 'daily' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Planned Tasks for Selected Day */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              برنامه و اولویت‌های {formatJalaliNumeric(selectedDay)}
            </h3>
            {dayTasks.length === 0 ? (
              <p className="text-xs text-zinc-500 py-8 text-center">
                وظیفه‌ای برای این روز برنامه‌ریزی نشده است.
              </p>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {dayTasks.map((t) => (
                  <div key={t.id} className="py-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setTaskStatus(t.id, t.status === 'completed' ? 'todo' : 'completed')
                        }
                        className="flex items-start gap-2.5 text-right flex-1 min-w-0"
                      >
                        {t.status === 'completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              t.status === 'completed' ? 'line-through text-zinc-400' : ''
                            }`}
                          >
                            {t.title}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                            اولویت {PRIORITY_LABELS[t.priority]} · تخمین {toPersianDigits(t.estimatedMinutes)} دقیقه · واقعی{' '}
                            {toPersianDigits(t.actualMinutes)} دقیقه
                            {t.scheduledStartTime ? ` · ساعت ${formatTime24Fa(t.scheduledStartTime)}` : ''}
                          </p>
                        </div>
                      </button>
                    </div>

                    {!t.scheduledStartTime && t.status !== 'completed' && (
                      <div className="flex items-center gap-2 pr-6">
                        <input
                          type="time"
                          value={timePick[t.id] || '16:00'}
                          onChange={(e) =>
                            setTimePick((prev) => ({ ...prev, [t.id]: e.target.value }))
                          }
                          className="text-xs px-2 py-1 rounded bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                        />
                        <button
                          type="button"
                          onClick={() => handleAllocateTime(t.id, t.title, t.estimatedMinutes)}
                          className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>تخصیص زمان در تقویم</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unfinished / Backlog Pool */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              وظایف آماده انتقال به این روز
            </h3>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-96 overflow-y-auto">
              {state.tasks
                .filter(
                  (t) =>
                    t.status !== 'completed' &&
                    t.status !== 'cancelled' &&
                    t.dueDate !== selectedDay
                )
                .map((t) => (
                  <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate">
                        {t.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                        {PRIORITY_LABELS[t.priority]} · سررسید فعلی {formatJalaliNumeric(t.dueDate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateTask(t.id, { dueDate: selectedDay })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 shrink-0"
                    >
                      <span>برنامه‌ریزی برای این روز</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <CalendarClock className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold">نمای کلی هفته جاری (شنبه تا جمعه)</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
            {weekDays.map((d) => {
              const items = state.tasks.filter((t) => t.dueDate === d.iso && t.status !== 'cancelled');
              const est = items.reduce((s, t) => s + t.estimatedMinutes, 0);
              return (
                <div
                  key={d.iso}
                  className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{PERSIAN_WEEKDAYS[d.weekdayIndex]}</span>
                    <span className="tabular-nums text-zinc-500">{toPersianDigits(d.jDay)}</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 tabular-nums">
                    {toPersianDigits(items.length)} وظیفه · {formatDurationFa(est)}
                  </p>
                  <div className="space-y-1">
                    {items.map((it) => (
                      <div
                        key={it.id}
                        className={`text-[11px] p-1.5 rounded bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 truncate ${
                          it.status === 'completed' ? 'line-through text-zinc-400' : ''
                        }`}
                      >
                        {it.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
