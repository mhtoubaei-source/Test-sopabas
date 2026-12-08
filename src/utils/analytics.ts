import type { CalendarEvent, Habit, NexusState, Task } from '../types/nexus';
import { addDaysISO, formatJalaliShortDay, getTodayISO, parseHHMMToMinutes } from './jalali';

export interface ProductivityBreakdown {
  totalScore: number;
  taskCompletionComponent: number; // 0..40
  habitConsistencyComponent: number; // 0..25
  focusQualityComponent: number; // 0..20
  estimationAccuracyComponent: number; // 0..15
  taskCompletionRate: number; // 0..100
  habitConsistencyRate: number; // 0..100
  focusMinutesToday: number;
  studyMinutesToday: number;
  estimationAccuracyRate: number; // 0..100
}

export function calculateHabitStreak(habitId: string, state: NexusState): number {
  const logs = state.habitLogs
    .filter((l) => l.habitId === habitId && l.completed)
    .map((l) => l.logDate);
  const logSet = new Set(logs);
  const today = getTodayISO();

  let streak = 0;
  let cursor = logSet.has(today) ? today : addDaysISO(today, -1);

  while (logSet.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export function calculateProductivityBreakdown(state: NexusState, targetDateIso = getTodayISO()): ProductivityBreakdown {
  const activeTasks = state.tasks.filter((t) => t.status !== 'cancelled');
  const todayRelevant = activeTasks.filter(
    (t) => t.dueDate === targetDateIso || (t.completedAt && t.completedAt.startsWith(targetDateIso))
  );
  const pool = todayRelevant.length > 0 ? todayRelevant : activeTasks;
  const completedInPool = pool.filter((t) => t.status === 'completed').length;
  const taskCompletionRate = pool.length > 0 ? Math.round((completedInPool / pool.length) * 100) : 100;

  // Habits today
  const activeHabits = state.habits;
  const completedHabitsToday = activeHabits.filter((h) =>
    state.habitLogs.some((l) => l.habitId === h.id && l.logDate === targetDateIso && l.completed)
  ).length;
  const habitConsistencyRate =
    activeHabits.length > 0 ? Math.round((completedHabitsToday / activeHabits.length) * 100) : 100;

  // Focus & Study today (target: 120 mins intentional deep work/study for full 20 pts)
  const focusMinutesToday = state.focusSessions
    .filter((f) => f.mode !== 'break' && f.startedAt.startsWith(targetDateIso))
    .reduce((sum, f) => sum + f.durationMinutes, 0);

  const studyMinutesToday = state.studySessions
    .filter((s) => s.sessionDate === targetDateIso)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const deepWorkMinutes = focusMinutesToday + studyMinutesToday;
  const focusRatio = Math.min(1, deepWorkMinutes / 120);

  // Estimation accuracy across completed tasks with actualMinutes > 0
  const measuredTasks = state.tasks.filter(
    (t) => t.status === 'completed' && t.estimatedMinutes > 0 && t.actualMinutes > 0
  );
  let estimationAccuracyRate = 85;
  if (measuredTasks.length > 0) {
    const avgAccuracy =
      measuredTasks.reduce((sum, t) => {
        const diff = Math.abs(t.actualMinutes - t.estimatedMinutes);
        const acc = Math.max(0, 1 - diff / Math.max(t.estimatedMinutes, t.actualMinutes));
        return sum + acc;
      }, 0) / measuredTasks.length;
    estimationAccuracyRate = Math.round(avgAccuracy * 100);
  }

  const taskCompletionComponent = Math.round((taskCompletionRate / 100) * 40);
  const habitConsistencyComponent = Math.round((habitConsistencyRate / 100) * 25);
  const focusQualityComponent = Math.round(focusRatio * 20);
  const estimationAccuracyComponent = Math.round((estimationAccuracyRate / 100) * 15);

  const totalScore = Math.min(
    100,
    taskCompletionComponent +
      habitConsistencyComponent +
      focusQualityComponent +
      estimationAccuracyComponent
  );

  return {
    totalScore,
    taskCompletionComponent,
    habitConsistencyComponent,
    focusQualityComponent,
    estimationAccuracyComponent,
    taskCompletionRate,
    habitConsistencyRate,
    focusMinutesToday,
    studyMinutesToday,
    estimationAccuracyRate,
  };
}

export interface DailySeriesPoint {
  dateIso: string;
  label: string;
  completedTasks: number;
  focusMinutes: number;
  studyMinutes: number;
  habitRate: number;
  productivityScore: number;
}

export function buildPerformanceSeries(state: NexusState, daysCount: number): DailySeriesPoint[] {
  const today = getTodayISO();
  const points: DailySeriesPoint[] = [];

  for (let i = daysCount - 1; i >= 0; i--) {
    const iso = addDaysISO(today, -i);
    const completedTasks = state.tasks.filter(
      (t) => t.status === 'completed' && (t.completedAt?.startsWith(iso) || t.dueDate === iso)
    ).length;

    const focusMinutes = state.focusSessions
      .filter((f) => f.mode !== 'break' && f.startedAt.startsWith(iso))
      .reduce((acc, f) => acc + f.durationMinutes, 0);

    const studyMinutes = state.studySessions
      .filter((s) => s.sessionDate === iso)
      .reduce((acc, s) => acc + s.durationMinutes, 0);

    const habitDone = state.habits.filter((h) =>
      state.habitLogs.some((l) => l.habitId === h.id && l.logDate === iso && l.completed)
    ).length;
    const habitRate = state.habits.length > 0 ? Math.round((habitDone / state.habits.length) * 100) : 0;

    const breakdown = calculateProductivityBreakdown(state, iso);

    points.push({
      dateIso: iso,
      label: formatJalaliShortDay(iso),
      completedTasks,
      focusMinutes,
      studyMinutes,
      habitRate,
      productivityScore: breakdown.totalScore,
    });
  }

  return points;
}

export interface ScheduleConflict {
  itemAId: string;
  itemATitle: string;
  itemBId: string;
  itemBTitle: string;
  dateIso: string;
  overlapStart: string;
  overlapEnd: string;
}

export function detectScheduleConflicts(
  events: CalendarEvent[],
  tasks: Task[],
  dateIso?: string
): ScheduleConflict[] {
  interface TimeBlock {
    id: string;
    title: string;
    dateIso: string;
    startMin: number;
    endMin: number;
    startStr: string;
    endStr: string;
  }

  const blocks: TimeBlock[] = [];

  for (const ev of events) {
    if (dateIso && ev.eventDate !== dateIso) continue;
    const startMin = parseHHMMToMinutes(ev.startTime);
    const endMin = parseHHMMToMinutes(ev.endTime);
    if (endMin > startMin) {
      blocks.push({
        id: ev.id,
        title: ev.title,
        dateIso: ev.eventDate,
        startMin,
        endMin,
        startStr: ev.startTime,
        endStr: ev.endTime,
      });
    }
  }

  for (const t of tasks) {
    if (t.status === 'completed' || t.status === 'cancelled') continue;
    if (!t.dueDate || !t.scheduledStartTime) continue;
    if (dateIso && t.dueDate !== dateIso) continue;
    const startMin = parseHHMMToMinutes(t.scheduledStartTime);
    const endMin = startMin + Math.max(15, t.estimatedMinutes);
    const endH = String(Math.floor(endMin / 60)).padStart(2, '0');
    const endM = String(endMin % 60).padStart(2, '0');
    blocks.push({
      id: t.id,
      title: t.title,
      dateIso: t.dueDate,
      startMin,
      endMin,
      startStr: t.scheduledStartTime,
      endStr: `${endH}:${endM}`,
    });
  }

  const conflicts: ScheduleConflict[] = [];
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i];
      const b = blocks[j];
      if (a.dateIso !== b.dateIso) continue;
      if (a.startMin < b.endMin && b.startMin < a.endMin) {
        const maxStart = Math.max(a.startMin, b.startMin);
        const minEnd = Math.min(a.endMin, b.endMin);
        const fmt = (m: number) =>
          `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
        conflicts.push({
          itemAId: a.id,
          itemATitle: a.title,
          itemBId: b.id,
          itemBTitle: b.title,
          dateIso: a.dateIso,
          overlapStart: fmt(maxStart),
          overlapEnd: fmt(minEnd),
        });
      }
    }
  }

  return conflicts;
}

export function getWeeklyHabitCompletionRate(habit: Habit, state: NexusState): number {
  const today = getTodayISO();
  let done = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDaysISO(today, -i);
    if (state.habitLogs.some((l) => l.habitId === habit.id && l.logDate === d && l.completed)) {
      done += 1;
    }
  }
  const target = habit.targetFrequency === 'daily' ? 7 : Math.max(1, habit.weeklyTargetCount);
  return Math.min(100, Math.round((done / target) * 100));
}
