export type LifeArea = 'mental' | 'fisico' | 'espiritual' | 'profissional' | 'pessoal';
export type Priority = 'baixa' | 'media' | 'alta';
export type RepeatRule = 'nenhuma' | 'diaria' | 'dias_uteis' | 'semanal' | 'mensal';
export type ThemeMode = 'light' | 'dark';
export type VisualProfile = 'male' | 'female' | 'balanced';
export type UserRole = 'user' | 'admin';

export type NavSection = 'home' | 'routine' | 'library' | 'goals' | 'progress' | 'admin' | 'settings';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  roleTitle?: string;
  role?: UserRole;
  isOwner?: boolean;
  suspended?: boolean;
  theme: ThemeMode;
  visualProfile?: VisualProfile;
  wakeTime: string;
  sleepTime: string;
  dailyReadingGoal: number;
  monthlyBudget: number;
  currency: string;
  notificationsEnabled: boolean;
  defaultLeadMinutes: number;
  alarmSoundEnabled: boolean;
  defaultAlarmTone?: string;
  createdAt: string;
}

export interface AppConfig {
  announcementEnabled: boolean;
  announcementTitle: string;
  announcementMessage: string;
  announcementType: 'info' | 'destaque' | 'alerta';
  maintenanceMode: boolean;
  maintenanceMessage: string;
  allowNewRegistrations: boolean;
  welcomeMessage: string;
  updatedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actorEmail: string;
  details: string;
  createdAt: string;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isOwner: boolean;
  suspended: boolean;
  visualProfile: VisualProfile;
  createdAt: string;
  stats: {
    activities: number;
    completedActivities: number;
    books: number;
    videos: number;
    goals: number;
    habits: number;
    finances: number;
    journal: number;
  };
}

export interface AdminOverviewResponse {
  totals: {
    users: number;
    activeUsers: number;
    suspendedUsers: number;
    admins: number;
    activities: number;
    completedActivities: number;
    books: number;
    videos: number;
    goals: number;
    habits: number;
    finances: number;
    journal: number;
  };
  users: AdminUserSummary[];
  appConfig: AppConfig;
  auditLogs: AuditLogEntry[];
}

export interface ActivityAttachment {
  type: 'book' | 'video' | 'workout';
  // Book fields
  bookId?: string;
  bookTitle?: string;
  bookTheme?: string;
  bookAuthor?: string;
  bookCoverUrl?: string;
  bookCurrentPage?: number;
  // Video fields
  videoId?: string;
  videoUrl?: string;
  videoTitle?: string;
  videoChannel?: string;
  videoThumbnailUrl?: string;
  // Workout fields
  workoutId?: string;
  workoutTitle?: string;
  workoutDurationMin?: number;
  workoutSummary?: string;
}

export interface Activity {
  id: string;
  title: string;
  description: string;
  notes: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  priority: Priority;
  category: LifeArea;
  repeat: RepeatRule;
  completed: boolean;
  completedAt?: string;
  postponedCount: number;
  // Alarm & notification config
  alarmEnabled: boolean;
  alarmTime: string; // HH:MM
  leadMinutes: number;
  alarmRepeat: 'uma_vez' | 'a_cada_5m' | 'diario';
  alarmSound: boolean;
  alarmTone?: string;
  alarmCustomToneName?: string;
  alarmMessage: string;
  attachment?: ActivityAttachment;
  createdAt: string;
  updatedAt: string;
}

export interface BookReadingLog {
  id: string;
  date: string;
  pagesRead: number;
  fromPage: number;
  toPage: number;
  note?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  description: string;
  coverUrl: string;
  totalPages: number;
  currentPage: number;
  dailyGoal: number;
  status: 'quero_ler' | 'a_ler' | 'concluido';
  area: LifeArea;
  logs: BookReadingLog[];
  createdAt: string;
  updatedAt: string;
}

export interface VideoItem {
  id: string;
  url: string;
  videoId: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
  category: string;
  playlist: string;
  area: LifeArea;
  watched: boolean;
  watchedAt?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  notes: string;
  createdAt: string;
}

export type GoalHorizon = 'diaria' | 'semanal' | 'mensal' | 'anual';

export interface Goal {
  id: string;
  title: string;
  description: string;
  horizon: GoalHorizon;
  area: LifeArea;
  deadline: string; // YYYY-MM-DD
  targetValue: number;
  currentValue: number;
  unit: string;
  priority: Priority;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface Habit {
  id: string;
  title: string;
  area: LifeArea;
  frequency: 'diario' | 'dias_uteis' | 'semanal';
  targetTime?: string;
  completedDates: string[]; // YYYY-MM-DD[]
  createdAt: string;
}

export interface FinanceTransaction {
  id: string;
  type: 'receita' | 'despesa' | 'poupanca';
  title: string;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD (unique per user)
  didToday: string;
  learned: string;
  wentWell: string;
  toImprove: string;
  tomorrowGoals: string;
  updatedAt: string;
}

export interface SuggestedActivity {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  category: LifeArea;
  priority: Priority;
  description: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestions?: SuggestedActivity[];
  createdAt: string;
}

export interface UserDataBundle {
  activities: Activity[];
  books: Book[];
  videos: VideoItem[];
  goals: Goal[];
  habits: Habit[];
  finances: FinanceTransaction[];
  financeCategories: string[];
  videoPlaylists: string[];
  journal: JournalEntry[];
  assistantHistory: AssistantMessage[];
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
  data: UserDataBundle;
}
