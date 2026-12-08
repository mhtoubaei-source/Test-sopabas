import type { NexusState } from '../types/nexus';
import {
  formatJalaliLong,
  formatJalaliNumeric,
  formatTime24Fa,
  getTodayISO,
  toPersianDigits,
} from './jalali';
import {
  calculateHabitStreak,
  calculateProductivityBreakdown,
  detectScheduleConflicts,
} from './analytics';

export function buildAIContextSummary(state: NexusState): string {
  const today = getTodayISO();
  const breakdown = calculateProductivityBreakdown(state, today);
  const conflicts = detectScheduleConflicts(state.calendarEvents, state.tasks, today);

  const overdueTasks = state.tasks.filter(
    (t) => t.status !== 'completed' && t.status !== 'cancelled' && t.dueDate && t.dueDate < today
  );
  const todayTasks = state.tasks.filter(
    (t) => t.status !== 'completed' && t.status !== 'cancelled' && t.dueDate === today
  );
  const postponedTasks = state.tasks.filter((t) => t.postponedCount > 0);

  const lines: string[] = [
    `تاریخ امروز: ${formatJalaliLong(today)} (${formatJalaliNumeric(today)})`,
    `ساعات کاری کاربر: ${formatTime24Fa(state.settings.workStartTime)} تا ${formatTime24Fa(state.settings.workEndTime)}`,
    `امتیاز بهره‌وری امروز: ${toPersianDigits(breakdown.totalScore)} از ۱۰۰ (تکمیل وظایف: ${toPersianDigits(breakdown.taskCompletionRate)}٪، عادت‌ها: ${toPersianDigits(breakdown.habitConsistencyRate)}٪، تمرکز: ${toPersianDigits(breakdown.focusMinutesToday)} دقیقه، مطالعه: ${toPersianDigits(breakdown.studyMinutesToday)} دقیقه، دقت تخمین: ${toPersianDigits(breakdown.estimationAccuracyRate)}٪)`,
    '',
    `اهداف فعال (${toPersianDigits(state.goals.filter((g) => g.status === 'active').length)} مورد):`,
    ...state.goals
      .filter((g) => g.status === 'active')
      .map(
        (g) =>
          `- ${g.title} | پیشرفت: ${toPersianDigits(g.progress)}٪ | سررسید: ${formatJalaliNumeric(g.targetDate)} | اولویت: ${g.priority}`
      ),
    '',
    `پروژه‌های فعال (${toPersianDigits(state.projects.filter((p) => p.status === 'active').length)} مورد):`,
    ...state.projects
      .filter((p) => p.status === 'active')
      .map(
        (p) =>
          `- ${p.name} | پیشرفت: ${toPersianDigits(p.progress)}٪ | مهلت: ${formatJalaliNumeric(p.deadline)}`
      ),
    '',
    `وظایف امروز (${toPersianDigits(todayTasks.length)} مورد):`,
    ...todayTasks.map(
      (t) =>
        `- [${t.status}] ${t.title} | اولویت: ${t.priority} | تخمین: ${toPersianDigits(t.estimatedMinutes)} دقیقه | واقعی: ${toPersianDigits(t.actualMinutes)} دقیقه | ساعت: ${t.scheduledStartTime ? formatTime24Fa(t.scheduledStartTime) : 'تعیین‌نشده'}`
    ),
    '',
    `وظایف معوقه (${toPersianDigits(overdueTasks.length)} مورد):`,
    ...overdueTasks.map(
      (t) =>
        `- ${t.title} | سررسید قبلی: ${formatJalaliNumeric(t.dueDate)} | دفعات تعویق: ${toPersianDigits(t.postponedCount)} | اولویت: ${t.priority}`
    ),
    '',
    `وظایف دارای سابقه تعویق: ${postponedTasks.map((t) => `${t.title} (${toPersianDigits(t.postponedCount)} بار)`).join('، ') || 'ندارد'}`,
    '',
    `رویدادهای تقویم امروز:`,
    ...state.calendarEvents
      .filter((e) => e.eventDate === today)
      .map((e) => `- ${e.title}: ${formatTime24Fa(e.startTime)} تا ${formatTime24Fa(e.endTime)}`),
    `تداخل‌های زمانی امروز: ${toPersianDigits(conflicts.length)} مورد`,
    '',
    `دروس و وضعیت مطالعه در برابر تسلط واقعی:`,
    ...state.courses.flatMap((c) =>
      c.chapters.map(
        (ch) =>
          `- درس ${c.title} / ${ch.title}: مطالعه ${toPersianDigits(ch.studyCompletion)}٪ | تسلط واقعی ${toPersianDigits(ch.masteryLevel)}٪ | مرور بعدی: ${formatJalaliNumeric(ch.nextReviewDate)}`
      )
    ),
    '',
    `آزمون‌های پیش‌رو:`,
    ...state.exams.map(
      (ex) => `- ${ex.title} در تاریخ ${formatJalaliNumeric(ex.examDate)} | آمادگی: ${toPersianDigits(ex.readinessScore)}٪`
    ),
    '',
    `عادت‌ها و رشته پیوستگی:`,
    ...state.habits.map(
      (h) => `- ${h.title}: رشته فعلی ${toPersianDigits(calculateHabitStreak(h.id, state))} روز`
    ),
  ];

  return lines.join('\n');
}
