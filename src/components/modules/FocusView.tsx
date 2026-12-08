import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, RotateCcw, Star } from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import { formatDurationFa, formatTime24Fa, formatJalaliNumeric, toPersianDigits } from '../../utils/jalali';

type TimerMode = 'pomodoro' | 'custom' | 'stopwatch' | 'break';

export const FocusView: React.FC = () => {
  const { state, recordFocusSession } = useNexus();

  const [mode, setMode] = useState<TimerMode>('pomodoro');
  const [customMinutes, setCustomMinutes] = useState(45);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');

  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [startedAtIso, setStartedAtIso] = useState<string | null>(null);
  const [focusRating, setFocusRating] = useState(5);
  const [notes, setNotes] = useState('');

  const intervalRef = useRef<number | null>(null);

  const targetSeconds =
    mode === 'pomodoro'
      ? state.settings.pomodoroFocusMinutes * 60
      : mode === 'break'
      ? state.settings.pomodoroBreakMinutes * 60
      : mode === 'custom'
      ? customMinutes * 60
      : 0;

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  const handleStart = () => {
    if (!startedAtIso) setStartedAtIso(new Date().toISOString());
    setIsRunning(true);
  };

  const handleFinishAndSave = () => {
    setIsRunning(false);
    const durationMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    const endIso = new Date().toISOString();
    const startIso = startedAtIso || new Date(Date.now() - durationMinutes * 60000).toISOString();

    recordFocusSession({
      taskId: selectedTaskId || undefined,
      projectId: selectedProjectId || undefined,
      courseId: selectedCourseId || undefined,
      mode,
      startedAt: startIso,
      endedAt: endIso,
      durationMinutes,
      focusRating,
      notes: notes.trim(),
    });

    setElapsedSeconds(0);
    setStartedAtIso(null);
    setNotes('');
  };

  const handleReset = () => {
    setIsRunning(false);
    setElapsedSeconds(0);
    setStartedAtIso(null);
  };

  const displaySeconds =
    mode === 'stopwatch' ? elapsedSeconds : Math.max(0, targetSeconds - elapsedSeconds);
  const mins = Math.floor(displaySeconds / 60);
  const secs = displaySeconds % 60;
  const formattedClock = toPersianDigits(
    `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  );

  const progressPct =
    mode === 'stopwatch' || targetSeconds === 0
      ? 0
      : Math.min(100, Math.round((elapsedSeconds / targetSeconds) * 100));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">تمرکز و زمان‌سنجی</h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          پومودورو، تایمر سفارشی، کرنومتر و ثبت خودکار زمان در وظایف و پروژه‌ها
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Timer Card */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg">
            {(
              [
                ['pomodoro', `پومودورو (${toPersianDigits(state.settings.pomodoroFocusMinutes)} دقیقه)`],
                ['custom', 'تایمر سفارشی'],
                ['stopwatch', 'کرنومتر'],
                ['break', `استراحت (${toPersianDigits(state.settings.pomodoroBreakMinutes)} دقیقه)`],
              ] as Array<[TimerMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                disabled={isRunning}
                onClick={() => {
                  setMode(m);
                  setElapsedSeconds(0);
                  setStartedAtIso(null);
                }}
                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  mode === m
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'custom' && (
            <div className="flex items-center justify-center gap-3">
              <label className="text-xs text-zinc-500">مدت جلسه (دقیقه):</label>
              <input
                type="number"
                min={5}
                max={240}
                disabled={isRunning}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Number(e.target.value))}
                className="w-24 px-3 py-1.5 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-center tabular-nums"
              />
            </div>
          )}

          <div className="py-6 text-center space-y-3">
            <div className="text-6xl sm:text-7xl font-extrabold font-mono-num tracking-tight text-zinc-900 dark:text-zinc-100 tabular-nums">
              {formattedClock}
            </div>
            {mode !== 'stopwatch' && (
              <div className="max-w-md mx-auto h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}
            <p className="text-xs text-zinc-500 tabular-nums">
              زمان سپری‌شده: {formatDurationFa(Math.floor(elapsedSeconds / 60))}
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!isRunning ? (
              <button
                type="button"
                onClick={handleStart}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
              >
                <Play className="w-4 h-4" />
                <span>{elapsedSeconds > 0 ? 'ادامه' : 'شروع تمرکز'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsRunning(false)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700"
              >
                <Pause className="w-4 h-4" />
                <span>توقف موقت</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleFinishAndSave}
              disabled={elapsedSeconds < 5}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-40"
            >
              <Square className="w-4 h-4" />
              <span>پایان و ثبت جلسه</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="w-4 h-4" />
              <span>بازنشانی</span>
            </button>
          </div>

          {/* Link & Session Metadata */}
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            >
              <option value="">اتصال به وظیفه (اختیاری)</option>
              {state.tasks
                .filter((t) => t.status !== 'completed')
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
            </select>

            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            >
              <option value="">اتصال به پروژه (اختیاری)</option>
              {state.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            >
              <option value="">اتصال به درس (اختیاری)</option>
              {state.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500">امتیاز کیفیت تمرکز:</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFocusRating(star)}
                    className={`p-1 ${star <= focusRating ? 'text-amber-500' : 'text-zinc-300 dark:text-zinc-700'}`}
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              placeholder="یادداشت کوتاه درباره این جلسه..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
        </div>

        {/* Session History */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">تاریخچه جلسات تمرکز</h3>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[460px] overflow-y-auto">
            {state.focusSessions.map((fs) => {
              const linkedTask = fs.taskId ? state.tasks.find((t) => t.id === fs.taskId) : null;
              return (
                <div key={fs.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {linkedTask ? linkedTask.title : 'جلسه تمرکز عمومی'}
                    </span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {formatDurationFa(fs.durationMinutes)}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 tabular-nums">
                    {formatJalaliNumeric(fs.startedAt.slice(0, 10))} · {formatTime24Fa(fs.startedAt)} تا{' '}
                    {formatTime24Fa(fs.endedAt)} · امتیاز {toPersianDigits(fs.focusRating)} از ۵
                  </p>
                  {fs.notes && <p className="text-[11px] text-zinc-600 dark:text-zinc-400">{fs.notes}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
