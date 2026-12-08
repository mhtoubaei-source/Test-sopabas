import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type {
  AIActionLog,
  AIRecommendation,
  Assignment,
  AttachmentItem,
  CalendarEvent,
  Course,
  CourseChapter,
  Exam,
  FocusSession,
  Goal,
  Habit,
  ModuleId,
  NexusState,
  Note,
  NotificationItem,
  Project,
  StudySession,
  Task,
  TaskStatus,
  TimeEntry,
  UserProfile,
  UserSettings,
} from '../types/nexus';
import { createInitialSeedState } from '../data/seedData';
import { addDaysISO, getTodayISO } from '../utils/jalali';

const STORAGE_KEY = 'nexus_os_state_v1';

function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialState(): NexusState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as NexusState;
      if (parsed && parsed.profile && Array.isArray(parsed.tasks)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read local Nexus state:', err);
  }
  return createInitialSeedState();
}

interface NexusContextValue {
  state: NexusState;
  activeModule: ModuleId;
  setActiveModule: (module: ModuleId) => void;

  // Profile & Settings
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  toggleTheme: () => void;

  // Goals
  addGoal: (goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => Goal;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => void;
  addGoalMilestone: (goalId: string, title: string, targetDate?: string) => void;

  // Projects
  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  addProjectMilestone: (projectId: string, title: string, dueDate?: string) => void;

  // Tasks
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'postponedCount'>) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  setTaskStatus: (id: string, status: TaskStatus) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  rescheduleOverdueTasksToToday: () => number;

  // Calendar Events
  addCalendarEvent: (ev: Omit<CalendarEvent, 'id' | 'createdAt'>) => CalendarEvent;
  updateCalendarEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteCalendarEvent: (id: string) => void;

  // Study
  addCourse: (course: Omit<Course, 'id' | 'createdAt' | 'chapters'>) => Course;
  deleteCourse: (id: string) => void;
  addChapter: (courseId: string, chapter: Omit<CourseChapter, 'id' | 'courseId'>) => void;
  updateChapter: (courseId: string, chapterId: string, patch: Partial<CourseChapter>) => void;
  addStudySession: (session: Omit<StudySession, 'id' | 'createdAt'>) => void;
  addExam: (exam: Omit<Exam, 'id'>) => void;
  deleteExam: (id: string) => void;
  addAssignment: (asg: Omit<Assignment, 'id'>) => void;
  updateAssignment: (id: string, patch: Partial<Assignment>) => void;

  // Habits
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt'>) => Habit;
  deleteHabit: (id: string) => void;
  toggleHabitLog: (habitId: string, dateIso: string) => void;

  // Focus & Time
  recordFocusSession: (session: Omit<FocusSession, 'id'>) => void;

  // Notes & Attachments
  addNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => Note;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  addAttachment: (att: Omit<AttachmentItem, 'id' | 'createdAt'>) => void;
  deleteAttachment: (id: string) => void;

  // Notifications & AI
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addAIRecommendations: (recs: Omit<AIRecommendation, 'id' | 'createdAt' | 'status'>[]) => void;
  applyAIRecommendation: (recId: string) => void;
  dismissAIRecommendation: (recId: string) => void;
  addAIActionLog: (log: Omit<AIActionLog, 'id' | 'createdAt'>) => void;

  // Backup & Reset
  exportStateJson: () => string;
  importStateJson: (jsonText: string) => boolean;
  resetToDemoData: () => void;
}

const NexusContext = createContext<NexusContextValue | null>(null);

export const NexusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<NexusState>(loadInitialState);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');

  // Persist to localStorage immediately on state updates
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to persist Nexus state:', err);
    }
  }, [state]);

  // Apply Dark/Light theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const theme = state.settings.theme;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', shouldDark);
  }, [state.settings.theme]);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => {
      const next = prev.settings.theme === 'dark' ? 'light' : 'dark';
      return { ...prev, settings: { ...prev.settings, theme: next } };
    });
  }, []);

  // Goals
  const addGoal = useCallback((goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const created: Goal = { ...goal, id: uid('goal'), createdAt: now, updatedAt: now };
    setState((prev) => ({ ...prev, goals: [created, ...prev.goals] }));
    return created;
  }, []);

  const updateGoal = useCallback((id: string, patch: Partial<Goal>) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch, updatedAt: new Date().toISOString() } : g)),
    }));
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  }, []);

  const toggleGoalMilestone = useCallback((goalId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const milestones = g.milestones.map((m) =>
          m.id === milestoneId ? { ...m, isCompleted: !m.isCompleted } : m
        );
        const done = milestones.filter((m) => m.isCompleted).length;
        const progress = milestones.length > 0 ? Math.round((done / milestones.length) * 100) : g.progress;
        return {
          ...g,
          milestones,
          progress,
          status: progress === 100 ? 'completed' : g.status === 'completed' ? 'active' : g.status,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  }, []);

  const addGoalMilestone = useCallback((goalId: string, title: string, targetDate?: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const milestones = [
          ...g.milestones,
          { id: uid('gm'), goalId, title, targetDate, isCompleted: false },
        ];
        const done = milestones.filter((m) => m.isCompleted).length;
        const progress = Math.round((done / milestones.length) * 100);
        return { ...g, milestones, progress, updatedAt: new Date().toISOString() };
      }),
    }));
  }, []);

  // Projects
  const addProject = useCallback((project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const created: Project = { ...project, id: uid('proj'), createdAt: now, updatedAt: now };
    setState((prev) => ({ ...prev, projects: [created, ...prev.projects] }));
    return created;
  }, []);

  const updateProject = useCallback((id: string, patch: Partial<Project>) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p)),
    }));
  }, []);

  const deleteProject = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  }, []);

  const toggleProjectMilestone = useCallback((projectId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const milestones = p.milestones.map((m) =>
          m.id === milestoneId ? { ...m, isCompleted: !m.isCompleted } : m
        );
        const done = milestones.filter((m) => m.isCompleted).length;
        const progress = milestones.length > 0 ? Math.round((done / milestones.length) * 100) : p.progress;
        return { ...p, milestones, progress, updatedAt: new Date().toISOString() };
      }),
    }));
  }, []);

  const addProjectMilestone = useCallback((projectId: string, title: string, dueDate?: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const milestones = [
          ...p.milestones,
          { id: uid('pm'), projectId, title, dueDate, isCompleted: false },
        ];
        const done = milestones.filter((m) => m.isCompleted).length;
        const progress = Math.round((done / milestones.length) * 100);
        return { ...p, milestones, progress, updatedAt: new Date().toISOString() };
      }),
    }));
  }, []);

  // Tasks
  const addTask = useCallback((task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'postponedCount'>) => {
    const now = new Date().toISOString();
    const created: Task = {
      ...task,
      id: uid('task'),
      postponedCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, tasks: [created, ...prev.tasks] }));
    return created;
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const isPostponed =
          patch.dueDate && t.dueDate && patch.dueDate > t.dueDate ? t.postponedCount + 1 : t.postponedCount;
        return {
          ...t,
          ...patch,
          postponedCount: isPostponed,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  }, []);

  const setTaskStatus = useCallback((id: string, status: TaskStatus) => {
    setState((prev) => {
      const now = new Date().toISOString();
      const target = prev.tasks.find((t) => t.id === id);
      let nextTasks = prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              status,
              completedAt: status === 'completed' ? now : undefined,
              actualMinutes:
                status === 'completed' && t.actualMinutes === 0 ? t.estimatedMinutes : t.actualMinutes,
              updatedAt: now,
            }
          : t
      );

      // Handle recurring task auto-spawning when completed
      if (status === 'completed' && target && target.recurrenceRule !== 'none' && target.dueDate) {
        const delta =
          target.recurrenceRule === 'daily' ? 1 : target.recurrenceRule === 'weekly' ? 7 : 30;
        const nextDue = addDaysISO(target.dueDate, delta);
        const alreadySpawned = prev.tasks.some(
          (x) => x.title === target.title && x.dueDate === nextDue && x.status !== 'completed'
        );
        if (!alreadySpawned) {
          nextTasks = [
            {
              ...target,
              id: uid('task'),
              dueDate: nextDue,
              startDate: nextDue,
              status: 'todo',
              actualMinutes: 0,
              completedAt: undefined,
              subtasks: target.subtasks.map((s) => ({ ...s, id: uid('st'), isCompleted: false })),
              createdAt: now,
              updatedAt: now,
            },
            ...nextTasks,
          ];
        }
      }

      return { ...prev, tasks: nextTasks };
    });
  }, []);

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, isCompleted: !s.isCompleted } : s
              ),
              updatedAt: new Date().toISOString(),
            }
          : t
      ),
    }));
  }, []);

  const rescheduleOverdueTasksToToday = useCallback(() => {
    const today = getTodayISO();
    let count = 0;
    setState((prev) => {
      const tasks = prev.tasks.map((t) => {
        if (t.status !== 'completed' && t.status !== 'cancelled' && t.dueDate && t.dueDate < today) {
          count += 1;
          return {
            ...t,
            dueDate: today,
            postponedCount: t.postponedCount + 1,
            updatedAt: new Date().toISOString(),
          };
        }
        return t;
      });
      return { ...prev, tasks };
    });
    return count;
  }, []);

  // Calendar Events
  const addCalendarEvent = useCallback((ev: Omit<CalendarEvent, 'id' | 'createdAt'>) => {
    const created: CalendarEvent = { ...ev, id: uid('ev'), createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, calendarEvents: [...prev.calendarEvents, created] }));
    return created;
  }, []);

  const updateCalendarEvent = useCallback((id: string, patch: Partial<CalendarEvent>) => {
    setState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  }, []);

  const deleteCalendarEvent = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
    }));
  }, []);

  // Study
  const addCourse = useCallback((course: Omit<Course, 'id' | 'createdAt' | 'chapters'>) => {
    const created: Course = { ...course, id: uid('course'), chapters: [], createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, courses: [...prev.courses, created] }));
    return created;
  }, []);

  const deleteCourse = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== id),
    }));
  }, []);

  const addChapter = useCallback((courseId: string, chapter: Omit<CourseChapter, 'id' | 'courseId'>) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? { ...c, chapters: [...c.chapters, { ...chapter, id: uid('ch'), courseId }] }
          : c
      ),
    }));
  }, []);

  const updateChapter = useCallback((courseId: string, chapterId: string, patch: Partial<CourseChapter>) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? {
              ...c,
              chapters: c.chapters.map((ch) => (ch.id === chapterId ? { ...ch, ...patch } : ch)),
            }
          : c
      ),
    }));
  }, []);

  const addStudySession = useCallback((session: Omit<StudySession, 'id' | 'createdAt'>) => {
    const created: StudySession = { ...session, id: uid('ss'), createdAt: new Date().toISOString() };
    setState((prev) => {
      const nextCourses = session.chapterId
        ? prev.courses.map((c) =>
            c.id === session.courseId
              ? {
                  ...c,
                  chapters: c.chapters.map((ch) =>
                    ch.id === session.chapterId
                      ? {
                          ...ch,
                          masteryLevel: Math.round((ch.masteryLevel + session.selfAssessmentScore) / 2),
                        }
                      : ch
                  ),
                }
              : c
          )
        : prev.courses;
      return {
        ...prev,
        courses: nextCourses,
        studySessions: [created, ...prev.studySessions],
      };
    });
  }, []);

  const addExam = useCallback((exam: Omit<Exam, 'id'>) => {
    setState((prev) => ({ ...prev, exams: [...prev.exams, { ...exam, id: uid('exam') }] }));
  }, []);

  const deleteExam = useCallback((id: string) => {
    setState((prev) => ({ ...prev, exams: prev.exams.filter((e) => e.id !== id) }));
  }, []);

  const addAssignment = useCallback((asg: Omit<Assignment, 'id'>) => {
    setState((prev) => ({ ...prev, assignments: [...prev.assignments, { ...asg, id: uid('asg') }] }));
  }, []);

  const updateAssignment = useCallback((id: string, patch: Partial<Assignment>) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }, []);

  // Habits
  const addHabit = useCallback((habit: Omit<Habit, 'id' | 'createdAt'>) => {
    const created: Habit = { ...habit, id: uid('hab'), createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, habits: [...prev.habits, created] }));
    return created;
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
      habitLogs: prev.habitLogs.filter((l) => l.habitId !== id),
    }));
  }, []);

  const toggleHabitLog = useCallback((habitId: string, dateIso: string) => {
    setState((prev) => {
      const existing = prev.habitLogs.find((l) => l.habitId === habitId && l.logDate === dateIso);
      if (existing) {
        return {
          ...prev,
          habitLogs: prev.habitLogs.map((l) =>
            l.id === existing.id ? { ...l, completed: !l.completed } : l
          ),
        };
      }
      return {
        ...prev,
        habitLogs: [
          ...prev.habitLogs,
          { id: uid('hl'), habitId, logDate: dateIso, completed: true },
        ],
      };
    });
  }, []);

  // Focus & Time
  const recordFocusSession = useCallback((session: Omit<FocusSession, 'id'>) => {
    const created: FocusSession = { ...session, id: uid('fs') };
    const startD = new Date(session.startedAt);
    const endD = new Date(session.endedAt);
    const fmt = (d: Date) =>
      `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    const timeEntry: TimeEntry = {
      id: uid('te'),
      taskId: session.taskId,
      projectId: session.projectId,
      courseId: session.courseId,
      entryDate: session.startedAt.slice(0, 10),
      startTime: fmt(startD),
      endTime: fmt(endD),
      durationMinutes: session.durationMinutes,
      description: session.notes || 'جلسه تمرکز ثبت‌شده',
    };

    setState((prev) => ({
      ...prev,
      focusSessions: [created, ...prev.focusSessions],
      timeEntries: session.mode !== 'break' ? [timeEntry, ...prev.timeEntries] : prev.timeEntries,
      tasks:
        session.taskId && session.mode !== 'break'
          ? prev.tasks.map((t) =>
              t.id === session.taskId
                ? { ...t, actualMinutes: t.actualMinutes + session.durationMinutes }
                : t
            )
          : prev.tasks,
    }));
  }, []);

  // Notes & Attachments
  const addNote = useCallback((note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const created: Note = { ...note, id: uid('note'), createdAt: now, updatedAt: now };
    setState((prev) => ({ ...prev, notes: [created, ...prev.notes] }));
    return created;
  }, []);

  const updateNote = useCallback((id: string, patch: Partial<Note>) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)),
    }));
  }, []);

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
  }, []);

  const addAttachment = useCallback((att: Omit<AttachmentItem, 'id' | 'createdAt'>) => {
    const created: AttachmentItem = { ...att, id: uid('att'), createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, attachments: [created, ...prev.attachments] }));
  }, []);

  const deleteAttachment = useCallback((id: string) => {
    setState((prev) => ({ ...prev, attachments: prev.attachments.filter((a) => a.id !== id) }));
  }, []);

  // Notifications & AI
  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  }, []);

  const addAIRecommendations = useCallback(
    (recs: Omit<AIRecommendation, 'id' | 'createdAt' | 'status'>[]) => {
      const now = new Date().toISOString();
      const created: AIRecommendation[] = recs.map((r) => ({
        ...r,
        id: uid('airec'),
        status: 'pending',
        createdAt: now,
      }));
      setState((prev) => ({
        ...prev,
        aiRecommendations: [...created, ...prev.aiRecommendations.slice(0, 20)],
      }));
    },
    []
  );

  const applyAIRecommendation = useCallback((recId: string) => {
    setState((prev) => {
      const rec = prev.aiRecommendations.find((r) => r.id === recId);
      if (!rec || rec.status === 'applied') return prev;
      const today = getTodayISO();
      let nextTasks = prev.tasks;
      let nextEvents = prev.calendarEvents;

      if (rec.suggestedAction) {
        const { type, payload } = rec.suggestedAction;
        if (type === 'reschedule_overdue') {
          nextTasks = prev.tasks.map((t) =>
            t.status !== 'completed' && t.status !== 'cancelled' && t.dueDate && t.dueDate < today
              ? { ...t, dueDate: today, postponedCount: t.postponedCount + 1 }
              : t
          );
        } else if (type === 'create_time_block') {
          nextEvents = [
            ...prev.calendarEvents,
            {
              id: uid('ev'),
              title: String(payload.title || rec.title),
              description: rec.summary,
              eventDate: String(payload.eventDate || today),
              startTime: String(payload.startTime || '16:00'),
              endTime: String(payload.endTime || '17:00'),
              category: 'برنامه‌ریزی هوشمند',
              recurrenceRule: 'none',
              reminderMinutes: 15,
              isTimeBlock: true,
              createdAt: new Date().toISOString(),
            },
          ];
        } else if (type === 'create_task') {
          nextTasks = [
            {
              id: uid('task'),
              title: String(payload.title || rec.title),
              description: rec.summary,
              category: String(payload.category || 'مطالعه'),
              priority: 'high',
              startDate: today,
              dueDate: String(payload.dueDate || today),
              estimatedMinutes: Number(payload.estimatedMinutes || 45),
              actualMinutes: 0,
              status: 'todo',
              tags: ['پیشنهاد هوشمند'],
              notes: rec.reasoning,
              recurrenceRule: 'none',
              subtasks: [],
              postponedCount: 0,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            ...prev.tasks,
          ];
        }
      }

      const log: AIActionLog = {
        id: uid('ailog'),
        subsystem: rec.subsystem,
        actionTitle: `اعمال پیشنهاد: ${rec.title}`,
        details: rec.summary,
        automated: false,
        createdAt: new Date().toISOString(),
      };

      return {
        ...prev,
        tasks: nextTasks,
        calendarEvents: nextEvents,
        aiRecommendations: prev.aiRecommendations.map((r) =>
          r.id === recId ? { ...r, status: 'applied' } : r
        ),
        aiActionLogs: [log, ...prev.aiActionLogs],
      };
    });
  }, []);

  const dismissAIRecommendation = useCallback((recId: string) => {
    setState((prev) => ({
      ...prev,
      aiRecommendations: prev.aiRecommendations.map((r) =>
        r.id === recId ? { ...r, status: 'dismissed' } : r
      ),
    }));
  }, []);

  const addAIActionLog = useCallback((log: Omit<AIActionLog, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      aiActionLogs: [{ ...log, id: uid('ailog'), createdAt: new Date().toISOString() }, ...prev.aiActionLogs],
    }));
  }, []);

  const exportStateJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importStateJson = useCallback((jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as NexusState;
      if (parsed && parsed.profile && Array.isArray(parsed.tasks)) {
        setState(parsed);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const resetToDemoData = useCallback(() => {
    const fresh = createInitialSeedState();
    setState(fresh);
  }, []);

  return (
    <NexusContext.Provider
      value={{
        state,
        activeModule,
        setActiveModule,
        updateProfile,
        updateSettings,
        toggleTheme,
        addGoal,
        updateGoal,
        deleteGoal,
        toggleGoalMilestone,
        addGoalMilestone,
        addProject,
        updateProject,
        deleteProject,
        toggleProjectMilestone,
        addProjectMilestone,
        addTask,
        updateTask,
        deleteTask,
        setTaskStatus,
        toggleSubtask,
        rescheduleOverdueTasksToToday,
        addCalendarEvent,
        updateCalendarEvent,
        deleteCalendarEvent,
        addCourse,
        deleteCourse,
        addChapter,
        updateChapter,
        addStudySession,
        addExam,
        deleteExam,
        addAssignment,
        updateAssignment,
        addHabit,
        deleteHabit,
        toggleHabitLog,
        recordFocusSession,
        addNote,
        updateNote,
        deleteNote,
        addAttachment,
        deleteAttachment,
        markNotificationRead,
        markAllNotificationsRead,
        addAIRecommendations,
        applyAIRecommendation,
        dismissAIRecommendation,
        addAIActionLog,
        exportStateJson,
        importStateJson,
        resetToDemoData,
      }}
    >
      {children}
    </NexusContext.Provider>
  );
};

export function useNexus(): NexusContextValue {
  const ctx = useContext(NexusContext);
  if (!ctx) {
    throw new Error('useNexus must be used within NexusProvider');
  }
  return ctx;
}
