export type ModuleId =
  | 'dashboard'
  | 'goals'
  | 'projects'
  | 'tasks'
  | 'calendar'
  | 'planner'
  | 'study'
  | 'habits'
  | 'focus'
  | 'notes'
  | 'analytics'
  | 'ai'
  | 'settings';

export type ThemeMode = 'light' | 'dark' | 'system';
export type Priority = 'urgent' | 'high' | 'medium' | 'low';
export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled';
export type GoalHorizon = 'long_term' | 'medium_term' | 'short_term' | 'monthly' | 'weekly' | 'daily';
export type GoalStatus = 'active' | 'completed' | 'paused' | 'archived';
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
export type RecurrenceRule = 'none' | 'daily' | 'weekly' | 'monthly';
export type AIAutomationLevel = 'manual' | 'confirm' | 'auto_low_risk';
export type AISubsystem = 'planner' | 'analyst' | 'coach' | 'study' | 'prediction';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  roleTitle: string;
  avatarUrl?: string;
}

export interface DashboardWidgetConfig {
  id: string;
  title: string;
  visible: boolean;
}

export interface UserSettings {
  theme: ThemeMode;
  workStartTime: string; // HH:mm
  workEndTime: string;   // HH:mm
  pomodoroFocusMinutes: number;
  pomodoroBreakMinutes: number;
  aiAutomationLevel: AIAutomationLevel;
  dashboardWidgets: DashboardWidgetConfig[];
}

export interface GoalMilestone {
  id: string;
  goalId: string;
  title: string;
  targetDate?: string;
  isCompleted: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  horizon: GoalHorizon;
  category: string;
  priority: Priority;
  startDate: string;  // YYYY-MM-DD
  targetDate: string; // YYYY-MM-DD
  progress: number;   // 0-100
  status: GoalStatus;
  notes: string;
  milestones: GoalMilestone[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMilestone {
  id: string;
  projectId: string;
  title: string;
  dueDate?: string;
  isCompleted: boolean;
}

export interface AttachmentItem {
  id: string;
  entityType: 'project' | 'task' | 'course' | 'note';
  entityId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  dataUrl: string;
  createdAt: string;
}

export interface Project {
  id: string;
  goalId?: string;
  name: string;
  description: string;
  startDate: string;
  deadline?: string;
  priority: Priority;
  status: ProjectStatus;
  progress: number;
  notes: string;
  milestones: ProjectMilestone[];
  createdAt: string;
  updatedAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  isCompleted: boolean;
}

export interface Task {
  id: string;
  goalId?: string;
  projectId?: string;
  dependencyTaskId?: string;
  title: string;
  description: string;
  category: string;
  priority: Priority;
  startDate?: string;
  dueDate?: string;
  scheduledStartTime?: string; // HH:mm
  estimatedMinutes: number;
  actualMinutes: number;
  status: TaskStatus;
  tags: string[];
  notes: string;
  reminderTime?: string;
  recurrenceRule: RecurrenceRule;
  subtasks: Subtask[];
  postponedCount: number;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  taskId?: string;
  projectId?: string;
  title: string;
  description: string;
  eventDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  category: string;
  recurrenceRule: RecurrenceRule;
  reminderMinutes: number;
  isTimeBlock: boolean;
  createdAt: string;
}

export interface CourseChapter {
  id: string;
  courseId: string;
  subjectTitle: string;
  title: string;
  topics: string[];
  studyCompletion: number; // 0-100 (reading/watching done)
  masteryLevel: number;    // 0-100 (true comprehension)
  nextReviewDate?: string;
  notes: string;
}

export interface Course {
  id: string;
  title: string;
  instructor: string;
  semester: string;
  color: string;
  chapters: CourseChapter[];
  createdAt: string;
}

export interface StudySession {
  id: string;
  courseId: string;
  chapterId?: string;
  sessionDate: string; // YYYY-MM-DD
  durationMinutes: number;
  selfAssessmentScore: number; // 0-100
  notes: string;
  createdAt: string;
}

export interface Exam {
  id: string;
  courseId: string;
  title: string;
  examDate: string; // YYYY-MM-DD
  examTime: string; // HH:mm
  syllabus: string;
  readinessScore: number;
}

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  dueDate: string;
  status: 'pending' | 'in_progress' | 'submitted' | 'graded';
  grade?: number;
}

export interface Habit {
  id: string;
  title: string;
  description: string;
  targetFrequency: 'daily' | 'weekly' | 'custom';
  targetDays: number[]; // 0 = Saturday ... 6 = Friday
  weeklyTargetCount: number;
  category: string;
  createdAt: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  logDate: string; // YYYY-MM-DD
  completed: boolean;
  notes?: string;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  projectId?: string;
  courseId?: string;
  mode: 'pomodoro' | 'custom' | 'stopwatch' | 'break';
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  focusRating: number; // 1-5
  notes: string;
}

export interface TimeEntry {
  id: string;
  taskId?: string;
  projectId?: string;
  courseId?: string;
  entryDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  description: string;
}

export interface Note {
  id: string;
  projectId?: string;
  courseId?: string;
  taskId?: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'urgent' | 'success';
  isRead: boolean;
  actionModule?: ModuleId;
  createdAt: string;
}

export interface AISuggestedAction {
  type: 'reschedule_overdue' | 'create_time_block' | 'create_study_session' | 'adjust_estimate' | 'create_task';
  payload: Record<string, unknown>;
  buttonLabel: string;
}

export interface AIRecommendation {
  id: string;
  subsystem: AISubsystem;
  title: string;
  summary: string;
  reasoning: string;
  suggestedAction?: AISuggestedAction;
  status: 'pending' | 'applied' | 'dismissed';
  createdAt: string;
}

export interface AIActionLog {
  id: string;
  subsystem: AISubsystem | 'automation';
  actionTitle: string;
  details: string;
  automated: boolean;
  createdAt: string;
}

export interface NexusState {
  profile: UserProfile;
  settings: UserSettings;
  goals: Goal[];
  projects: Project[];
  tasks: Task[];
  calendarEvents: CalendarEvent[];
  courses: Course[];
  studySessions: StudySession[];
  exams: Exam[];
  assignments: Assignment[];
  habits: Habit[];
  habitLogs: HabitLog[];
  focusSessions: FocusSession[];
  timeEntries: TimeEntry[];
  notes: Note[];
  attachments: AttachmentItem[];
  notifications: NotificationItem[];
  aiRecommendations: AIRecommendation[];
  aiActionLogs: AIActionLog[];
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  urgent: 'فوری',
  high: 'بالا',
  medium: 'متوسط',
  low: 'کم',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: 'در صف انتظار',
  todo: 'برای انجام',
  in_progress: 'در حال انجام',
  on_hold: 'متوقف‌شده',
  completed: 'تکمیل‌شده',
  cancelled: 'لغوشده',
};

export const GOAL_HORIZON_LABELS: Record<GoalHorizon, string> = {
  long_term: 'بلندمدت',
  medium_term: 'میان‌مدت',
  short_term: 'کوتاه‌مدت',
  monthly: 'ماهانه',
  weekly: 'هفتگی',
  daily: 'روزانه',
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: 'در حال برنامه‌ریزی',
  active: 'فعال',
  on_hold: 'متوقف‌شده',
  completed: 'تکمیل‌شده',
  cancelled: 'لغوشده',
};

export const RECURRENCE_LABELS: Record<RecurrenceRule, string> = {
  none: 'بدون تکرار',
  daily: 'روزانه',
  weekly: 'هفتگی',
  monthly: 'ماهانه',
};
