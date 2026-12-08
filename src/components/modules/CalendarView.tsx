import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Plus,
  AlertTriangle,
  Trash2,
  GripVertical,
} from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import {
  PERSIAN_WEEKDAYS,
  addDaysISO,
  formatJalaliLong,
  formatJalaliMonthYear,
  formatJalaliNumeric,
  formatTime24Fa,
  getJalaliMonthGrid,
  getJalaliWeekDays,
  getJalaliYearMonth,
  getTodayISO,
  jalaliToDate,
  shiftJalaliMonth,
  toPersianDigits,
} from '../../utils/jalali';
import { detectScheduleConflicts } from '../../utils/analytics';
import { JalaliDatePicker } from '../shared/JalaliDatePicker';
import type { RecurrenceRule } from '../../types/nexus';

type CalendarMode = 'daily' | 'weekly' | 'monthly';

export const CalendarView: React.FC = () => {
  const { state, addCalendarEvent, updateCalendarEvent, deleteCalendarEvent, updateTask } = useNexus();
  const today = getTodayISO();

  const [mode, setMode] = useState<CalendarMode>('weekly');
  const [selectedDate, setSelectedDate] = useState(today);
  const ym = getJalaliYearMonth(selectedDate);
  const [viewYear, setViewYear] = useState(ym.year);
  const [viewMonth, setViewMonth] = useState(ym.month);

  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState(today);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [category, setCategory] = useState('برنامه‌ریزی');
  const [isTimeBlock, setIsTimeBlock] = useState(true);
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>('none');

  const conflicts = detectScheduleConflicts(state.calendarEvents, state.tasks);
  const weekDays = getJalaliWeekDays(selectedDate);
  const monthCells = getJalaliMonthGrid(viewYear, viewMonth);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addCalendarEvent({
      title: title.trim(),
      description: '',
      eventDate,
      startTime,
      endTime,
      category,
      recurrenceRule,
      reminderMinutes: 15,
      isTimeBlock,
    });
    setTitle('');
    setShowAdd(false);
  };

  // Drag & Drop handlers for scheduling tasks or moving events across days
  const handleDropOnDate = (targetIso: string, e: React.DragEvent) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/task-id');
    const eventId = e.dataTransfer.getData('text/event-id');
    if (taskId) {
      updateTask(taskId, { dueDate: targetIso, scheduledStartTime: '10:00' });
    } else if (eventId) {
      updateCalendarEvent(eventId, { eventDate: targetIso });
    }
  };

  const unscheduledTasks = state.tasks.filter(
    (t) => t.status !== 'completed' && t.status !== 'cancelled' && !t.scheduledStartTime
  );

  const dayEvents = state.calendarEvents
    .filter((e) => e.eventDate === selectedDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const dayScheduledTasks = state.tasks.filter(
    (t) => t.dueDate === selectedDate && t.scheduledStartTime && t.status !== 'cancelled'
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">تقویم هوشمند شمسی</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            شروع هفته از شنبه · فرمت ۲۴ ساعته · زمان‌بندی کشیدن و رها کردن و تشخیص تداخل
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg">
            {(
              [
                ['daily', 'روزانه'],
                ['weekly', 'هفتگی'],
                ['monthly', 'ماهانه'],
              ] as Array<[CalendarMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === m
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setEventDate(selectedDate);
              setShowAdd((s) => !s);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" />
            <span>رویداد / بلوک زمانی</span>
          </button>
        </div>
      </div>

      {/* Conflict Detector Banner */}
      {conflicts.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>تداخل زمانی شناسایی شد ({toPersianDigits(conflicts.length)} مورد)</span>
          </div>
          {conflicts.map((c, idx) => (
            <p key={idx} className="text-xs text-amber-700 dark:text-amber-300/90 tabular-nums">
              • تاریخ {formatJalaliNumeric(c.dateIso)}: «{c.itemATitle}» و «{c.itemBTitle}» در بازه{' '}
              {formatTime24Fa(c.overlapStart)} تا {formatTime24Fa(c.overlapEnd)} هم‌پوشانی دارند.
            </p>
          ))}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                عنوان رویداد یا بلوک تمرکز
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <JalaliDatePicker label="تاریخ شمسی" value={eventDate} onChange={setEventDate} />
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                دسته‌بندی
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                ساعت شروع (۲۴ ساعته)
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                ساعت پایان (۲۴ ساعته)
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                تکرار
              </label>
              <select
                value={recurrenceRule}
                onChange={(e) => setRecurrenceRule(e.target.value as RecurrenceRule)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              >
                <option value="none">بدون تکرار</option>
                <option value="daily">روزانه</option>
                <option value="weekly">هفتگی</option>
                <option value="monthly">ماهانه</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={isTimeBlock}
                onChange={(e) => setIsTimeBlock(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              <span>ثبت به عنوان بلوک زمانی تمرکز (Time Block)</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 text-xs rounded-lg text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
              >
                ثبت در تقویم
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* Main Calendar Area */}
        <div className="xl:col-span-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          {/* Calendar Toolbar */}
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (mode === 'monthly') {
                    const s = shiftJalaliMonth(viewYear, viewMonth, -1);
                    setViewYear(s.year);
                    setViewMonth(s.month);
                  } else if (mode === 'weekly') {
                    setSelectedDate(addDaysISO(selectedDate, -7));
                  } else {
                    setSelectedDate(addDaysISO(selectedDate, -1));
                  }
                }}
                aria-label="بازه قبلی"
                className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(today);
                  const t = getJalaliYearMonth(today);
                  setViewYear(t.year);
                  setViewMonth(t.month);
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                امروز
              </button>
              <button
                type="button"
                onClick={() => {
                  if (mode === 'monthly') {
                    const s = shiftJalaliMonth(viewYear, viewMonth, 1);
                    setViewYear(s.year);
                    setViewMonth(s.month);
                  } else if (mode === 'weekly') {
                    setSelectedDate(addDaysISO(selectedDate, 7));
                  } else {
                    setSelectedDate(addDaysISO(selectedDate, 1));
                  }
                }}
                aria-label="بازه بعدی"
                className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {mode === 'monthly'
                ? formatJalaliMonthYear(jalaliToDate(viewYear, viewMonth, 1))
                : formatJalaliLong(selectedDate)}
            </h3>
          </div>

          {mode === 'daily' && (
            <div className="space-y-2">
              {dayEvents.length === 0 && dayScheduledTasks.length === 0 ? (
                <p className="text-xs text-zinc-500 py-10 text-center">
                  برای این روز رویداد یا وظیفه زمان‌بندی‌شده‌ای ثبت نشده است.
                </p>
              ) : (
                <>
                  {dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/event-id', ev.id)}
                      className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {ev.title}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                          {formatTime24Fa(ev.startTime)} تا {formatTime24Fa(ev.endTime)} · {ev.category}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteCalendarEvent(ev.id)}
                        className="p-2 text-zinc-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {dayScheduledTasks.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          وظیفه: {t.title}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                          شروع {formatTime24Fa(t.scheduledStartTime || '')} · مدت {toPersianDigits(t.estimatedMinutes)} دقیقه
                        </p>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {mode === 'weekly' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {weekDays.map((day) => {
                const items = state.calendarEvents
                  .filter((e) => e.eventDate === day.iso)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));
                const dTasks = state.tasks.filter(
                  (t) => t.dueDate === day.iso && t.status !== 'cancelled'
                );
                return (
                  <div
                    key={day.iso}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropOnDate(day.iso, e)}
                    onClick={() => setSelectedDate(day.iso)}
                    className={`min-h-[180px] p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      day.iso === selectedDate
                        ? 'border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/20'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-950/40'
                    }`}
                  >
                    <div className="pb-2 mb-2 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        {PERSIAN_WEEKDAYS[day.weekdayIndex]}
                      </span>
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          day.isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-500'
                        }`}
                      >
                        {toPersianDigits(day.jDay)}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {items.map((ev) => (
                        <div
                          key={ev.id}
                          draggable
                          onDragStart={(e) => e.dataTransfer.setData('text/event-id', ev.id)}
                          className="p-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px]"
                        >
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {ev.title}
                          </p>
                          <p className="text-zinc-500 tabular-nums mt-0.5">
                            {formatTime24Fa(ev.startTime)} - {formatTime24Fa(ev.endTime)}
                          </p>
                        </div>
                      ))}
                      {dTasks.map((dt) => (
                        <div
                          key={dt.id}
                          draggable
                          onDragStart={(e) => e.dataTransfer.setData('text/task-id', dt.id)}
                          className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 text-[11px] truncate text-indigo-800 dark:text-indigo-200"
                        >
                          {dt.title}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {mode === 'monthly' && (
            <>
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-zinc-500 mb-2">
                {PERSIAN_WEEKDAYS.map((w) => (
                  <div key={w} className="truncate">
                    {w}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthCells.map((cell) => {
                  const evs = state.calendarEvents.filter((e) => e.eventDate === cell.iso);
                  return (
                    <div
                      key={cell.iso}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleDropOnDate(cell.iso, e)}
                      onClick={() => {
                        setSelectedDate(cell.iso);
                        setMode('daily');
                      }}
                      className={`min-h-[88px] p-1.5 rounded-lg border text-right cursor-pointer transition-colors ${
                        cell.isToday
                          ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/20'
                          : 'border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      } ${!cell.inCurrentMonth ? 'opacity-40' : ''}`}
                    >
                      <div className="text-xs font-semibold tabular-nums mb-1">
                        {toPersianDigits(cell.jDay)}
                      </div>
                      <div className="space-y-1">
                        {evs.slice(0, 2).map((ev) => (
                          <div
                            key={ev.id}
                            className="text-[10px] truncate px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                          >
                            {formatTime24Fa(ev.startTime)} {ev.title}
                          </div>
                        ))}
                        {evs.length > 2 && (
                          <div className="text-[10px] text-zinc-400 tabular-nums">
                            +{toPersianDigits(evs.length - 2)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Unscheduled Tasks Drag Sidebar */}
        <aside className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-3">
          <div>
            <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
              وظایف زمان‌بندی‌نشده
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              برای زمان‌بندی، وظیفه را روی هر روز تقویم بکشید و رها کنید
            </p>
          </div>
          <div className="space-y-2 max-h-[420px] overflow-y-auto">
            {unscheduledTasks.length === 0 ? (
              <p className="text-xs text-zinc-400 py-6 text-center">
                همه وظایف فعال زمان‌بندی شده‌اند.
              </p>
            ) : (
              unscheduledTasks.map((t) => (
                <div
                  key={t.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/task-id', t.id)}
                  className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 cursor-grab active:cursor-grabbing flex items-start gap-2"
                >
                  <GripVertical className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">
                      {t.title}
                    </p>
                    <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                      {toPersianDigits(t.estimatedMinutes)} دقیقه · {formatJalaliNumeric(t.dueDate)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
