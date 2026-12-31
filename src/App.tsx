import React, { useEffect, useState, useCallback } from 'react';
import {
  Home,
  CalendarDays,
  BookOpen,
  Target,
  BarChart3,
  Settings,
  Sun,
  Moon,
  MessageSquare,
  ShieldCheck,
  Megaphone,
  Wrench,
  X,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import type {
  Activity,
  ActivityAttachment,
  AppConfig,
  AssistantMessage,
  AuthResponse,
  Book,
  FinanceTransaction,
  Goal,
  Habit,
  JournalEntry,
  NavSection,
  SuggestedActivity,
  ThemeMode,
  UserDataBundle,
  UserProfile,
  VideoItem,
} from './types';
import { api } from './utils/api';
import { addDays, formatShortDatePt, genId, minutesToTime, timeToMinutes, toDateStr } from './utils/date';
import { listCustomRingtones, type CustomRingtoneMeta } from './utils/audioStore';
import { getWorkoutById, type QuickWorkout } from './workouts';
import { AuthScreen } from './components/AuthScreen';
import { HomeView } from './components/HomeView';
import { RoutineView } from './components/RoutineView';
import { LibraryView, type LibraryTab } from './components/LibraryView';
import { GoalsView } from './components/GoalsView';
import { ProgressView } from './components/ProgressView';
import { AdminView } from './components/AdminView';
import { SettingsView } from './components/SettingsView';
import { ActivityModal } from './components/ActivityModal';
import { AssistantPanel } from './components/AssistantPanel';
import { WorkoutPlayerModal } from './components/WorkoutPlayerModal';
import { AlarmDialog, ConfirmModal } from './components/Modals';
import { OfflineIndicator, PWAInstallButton } from './components/PWAComponents';
import { useAlarmEngine } from './hooks/useAlarmEngine';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'routine', label: 'Minha rotina', icon: CalendarDays },
  { id: 'library', label: 'Biblioteca', icon: BookOpen },
  { id: 'goals', label: 'Objetivos', icon: Target },
  { id: 'progress', label: 'Progresso', icon: BarChart3 },
  { id: 'settings', label: 'Definições', icon: Settings },
];

const EMPTY_DATA: UserDataBundle = {
  activities: [],
  books: [],
  videos: [],
  goals: [],
  habits: [],
  finances: [],
  financeCategories: ['Alimentação', 'Habitação', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Salário', 'Negócios', 'Investimentos', 'Outros'],
  videoPlaylists: ['Aprendizagem', 'Produtividade', 'Saúde & Treino', 'Desenvolvimento Pessoal'],
  journal: [],
  assistantHistory: [],
};

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('myday_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'dark';
  });

  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [data, setData] = useState<UserDataBundle>(EMPTY_DATA);
  const [appConfig, setAppConfig] = useState<AppConfig | null>(null);
  const [dismissedAnnouncementKey, setDismissedAnnouncementKey] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const loadAppConfig = useCallback(async () => {
    try {
      const cfg = await api.getAppConfig();
      setAppConfig(cfg);
    } catch {
      // non-blocking public config fetch
    }
  }, []);

  useEffect(() => {
    loadAppConfig();
  }, [loadAppConfig]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3500);
  }, []);

  // Modals & Drawers
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Partial<Activity> | null>(null);
  const [activityDefaultDate, setActivityDefaultDate] = useState<string>(toDateStr());
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('livros');
  const [activeWorkout, setActiveWorkout] = useState<QuickWorkout | null>(null);
  const [customRingtones, setCustomRingtones] = useState<CustomRingtoneMeta[]>([]);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ open: false, title: '', message: '', onConfirm: () => {} });

  // Load saved custom alarm songs from IndexedDB
  useEffect(() => {
    listCustomRingtones().then(setCustomRingtones).catch(() => {});
  }, []);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('myday_theme', theme);
    } catch {
      // ignore
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#101827' : '#FFFFFF');
  }, [theme]);

  const { activeAlarm, isPlaying, stopAlarmSound, dismissAlarm, snoozeAlarm, triggerTestAlarm } = useAlarmEngine(
    data.activities,
    user?.alarmSoundEnabled ?? true,
    user?.defaultAlarmTone || 'amanhecer'
  );

  const handleOpenAttachment = useCallback((att: ActivityAttachment) => {
    if (att.type === 'book') {
      setLibraryTab('livros');
      setActiveNav('library');
    } else if (att.type === 'workout') {
      const wk = getWorkoutById(att.workoutId);
      if (wk) {
        setActiveWorkout(wk);
      } else {
        setLibraryTab('exercicios');
        setActiveNav('library');
      }
    }
  }, []);

  const handleToggleTheme = async () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (token && user) {
      try {
        const res = await api.updateProfile(token, { theme: next });
        setUser(res.user);
      } catch {
        // non-blocking theme preference save
      }
    }
  };

  const handleAuthenticated = (auth: AuthResponse) => {
    setToken(auth.token);
    setUser(auth.user);
    setData({ ...EMPTY_DATA, ...auth.data });
    setTheme(auth.user.theme || theme);
    setActiveNav('home');
    setSyncError(null);
    loadAppConfig();
  };

  const persistCollection = useCallback(
    async <K extends keyof UserDataBundle>(key: K, nextItems: UserDataBundle[K], throwOnError = false) => {
      const previous = data[key];
      setData((prev) => ({ ...prev, [key]: nextItems }));
      if (!token) return;
      try {
        setSyncError(null);
        await api.saveCollection(token, key, nextItems);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Não foi possível guardar as alterações no servidor.';
        setSyncError(message);
        setData((prev) => ({ ...prev, [key]: previous }));
        if (throwOnError) {
          throw new Error(message);
        }
      }
    },
    [token, data]
  );

  const handleUpdateProfile = async (patch: Partial<UserProfile>) => {
    if (!token) return;
    const res = await api.updateProfile(token, patch);
    setUser(res.user);
    if (patch.theme) setTheme(patch.theme);
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await api.logout(token);
      } catch {
        // ignore network error on logout
      }
    }
    setToken(null);
    setUser(null);
    setData(EMPTY_DATA);
    setAssistantOpen(false);
  };

  const requestDelete = (title: string, message: string, onConfirm: () => void) => {
    setConfirmState({
      open: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const handleSaveActivity = async (activity: Activity) => {
    const exists = data.activities.some((a) => a.id === activity.id);
    const next = exists
      ? data.activities.map((a) => (a.id === activity.id ? activity : a))
      : [activity, ...data.activities];
    await persistCollection('activities', next, true);
    const today = toDateStr();
    const tomorrow = addDays(today, 1);
    if (exists) {
      showToast('Atividade atualizada.');
    } else if (activity.date === tomorrow) {
      showToast(`Atividade guardada para amanhã (${formatShortDatePt(activity.date)}).`);
    } else if (activity.date === today) {
      showToast('Atividade adicionada ao teu dia de hoje.');
    } else {
      showToast(`Atividade agendada para ${formatShortDatePt(activity.date)}.`);
    }
  };

  const handleToggleActivityComplete = (id: string) => {
    const next = data.activities.map((a) =>
      a.id === id
        ? { ...a, completed: !a.completed, completedAt: !a.completed ? new Date().toISOString() : undefined, updatedAt: new Date().toISOString() }
        : a
    );
    const target = next.find((a) => a.id === id);
    persistCollection('activities', next);
    if (target?.completed) showToast(`Concluída: ${target.title}`);
  };

  const handlePostponeActivity = (id: string, minutes: number) => {
    const next = data.activities.map((a) => {
      if (a.id !== id) return a;
      const newStart = minutesToTime(timeToMinutes(a.startTime) + minutes);
      const newEnd = minutesToTime(timeToMinutes(a.endTime) + minutes);
      return {
        ...a,
        startTime: newStart,
        endTime: newEnd,
        alarmTime: a.alarmEnabled ? newStart : a.alarmTime,
        postponedCount: (a.postponedCount || 0) + 1,
        updatedAt: new Date().toISOString(),
      };
    });
    persistCollection('activities', next);
    showToast(`Atividade adiada ${minutes} minutos.`);
  };

  const handleMoveActivity = (id: string, targetDate: string) => {
    const next = data.activities.map((a) =>
      a.id === id ? { ...a, date: targetDate, updatedAt: new Date().toISOString() } : a
    );
    persistCollection('activities', next);
    showToast(`Atividade transferida para ${formatShortDatePt(targetDate)}.`);
  };

  const handleDeleteActivity = (act: Activity) => {
    requestDelete(
      'Eliminar atividade',
      `Tens a certeza que queres eliminar "${act.title}"?`,
      () => {
        persistCollection('activities', data.activities.filter((a) => a.id !== act.id));
        showToast('Atividade eliminada.');
      }
    );
  };

  const handleToggleHabitToday = (habitId: string) => {
    const today = toDateStr();
    const next = data.habits.map((h) => {
      if (h.id !== habitId) return h;
      const has = h.completedDates.includes(today);
      return {
        ...h,
        completedDates: has ? h.completedDates.filter((d) => d !== today) : [...h.completedDates, today].sort(),
      };
    });
    persistCollection('habits', next);
  };

  const handleApplySuggestion = (sug: SuggestedActivity) => {
    const now = new Date().toISOString();
    const newAct: Activity = {
      id: genId(),
      title: sug.title,
      description: sug.description,
      notes: 'Sugerida pelo Assistente Inteligente e aprovada pelo utilizador.',
      date: sug.date,
      startTime: sug.startTime,
      endTime: sug.endTime,
      priority: sug.priority,
      category: sug.category,
      repeat: 'nenhuma',
      completed: false,
      postponedCount: 0,
      alarmEnabled: true,
      alarmTime: sug.startTime,
      leadMinutes: user?.defaultLeadMinutes ?? 10,
      alarmRepeat: 'uma_vez',
      alarmSound: user?.alarmSoundEnabled ?? true,
      alarmMessage: '',
      createdAt: now,
      updatedAt: now,
    };
    persistCollection('activities', [newAct, ...data.activities]);
  };

  const openCreateActivity = (defaultDate?: string, draft?: Partial<Activity>) => {
    setActivityDefaultDate(defaultDate || toDateStr());
    setEditingActivity(draft || null);
    setActivityModalOpen(true);
  };

  const isAdmin = Boolean(user && (user.role === 'admin' || user.isOwner));
  const navItems: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = isAdmin
    ? [
        ...NAV_ITEMS.slice(0, 5),
        { id: 'admin', label: 'Admin', icon: ShieldCheck },
        NAV_ITEMS[5],
      ]
    : NAV_ITEMS;

  const announcementKey = appConfig
    ? `${appConfig.announcementType}|${appConfig.announcementTitle}|${appConfig.announcementMessage}`
    : '';
  const showAnnouncement = Boolean(
    appConfig?.announcementEnabled &&
      (appConfig.announcementTitle.trim() || appConfig.announcementMessage.trim()) &&
      dismissedAnnouncementKey !== announcementKey
  );

  if (!user || !token) {
    return (
      <>
        <AuthScreen
          theme={theme}
          appConfig={appConfig}
          onToggleTheme={handleToggleTheme}
          onAuthenticated={handleAuthenticated}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (appConfig?.maintenanceMode && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F1F5F9] dark:bg-[#0B1120] text-[#101827] dark:text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 p-8 text-center shadow-lg">
          <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <Wrench className="w-6 h-6" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold tracking-tight">MYDAY em manutenção</h1>
          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {appConfig.maintenanceMessage || 'Estamos a melhorar o MYDAY. Voltamos em breve com novidades.'}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              type="button"
              onClick={loadAppConfig}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#101827] dark:bg-[#16A34A] hover:opacity-90 px-4 py-2.5 text-sm font-medium text-white cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Verificar novamente</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Terminar sessão</span>
            </button>
          </div>
        </div>
        <OfflineIndicator />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] dark:bg-[#0B1120] text-[#101827] dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[248px] shrink-0 flex-col bg-white dark:bg-[#101827] border-r border-slate-200/80 dark:border-slate-800 sticky top-0 h-screen">
        <div className="px-6 h-16 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
          <span className="font-display text-xl font-bold tracking-tight text-[#101827] dark:text-white">
            MYDAY
          </span>
          {isAdmin && (
            <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-[#16A34A]/15 text-[#16A34A]">
              <ShieldCheck className="w-3 h-3" />
              <span>{user.isOwner ? 'Dono' : 'Admin'}</span>
            </span>
          )}
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#101827] dark:bg-[#1E293B] text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-[#101827] dark:hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#16A34A]' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] py-2.5 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Assistente IA</span>
          </button>
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#101827] dark:text-white truncate">{user.name}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user.isOwner ? 'Proprietário · Admin' : user.role === 'admin' ? 'Administrador' : user.roleTitle || user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleTheme}
              className="p-1.5 rounded-lg text-slate-500 hover:text-[#101827] dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label="Alternar tema"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-white/95 dark:bg-[#101827]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <span className="font-display text-lg font-bold tracking-tight text-[#101827] dark:text-white whitespace-nowrap shrink-0">
            MYDAY
          </span>
          <div className="flex items-center gap-1.5">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className="p-2 rounded-lg text-[#16A34A] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Abrir assistente"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleToggleTheme}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Alternar tema"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {isAdmin && appConfig?.maintenanceMode && (
          <div className="mx-4 sm:mx-8 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
            <span className="inline-flex items-center gap-2 font-medium">
              <Wrench className="w-4 h-4 shrink-0" />
              <span>Modo de manutenção ativo — utilizadores comuns não conseguem aceder à app neste momento.</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveNav('admin')}
              className="font-semibold underline cursor-pointer"
            >
              Gerir no Painel Admin
            </button>
          </div>
        )}

        {syncError && (
          <div className="mx-4 sm:mx-8 mt-4 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm text-red-700 dark:text-red-300">
            {syncError}
          </div>
        )}

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
          {showAnnouncement && appConfig && (
            <div
              className={`mb-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
                appConfig.announcementType === 'alerta'
                  ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/70 text-red-800 dark:text-red-200'
                  : appConfig.announcementType === 'destaque'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-100'
                  : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-[#101827] dark:text-slate-100'
              }`}
            >
              <Megaphone
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  appConfig.announcementType === 'alerta'
                    ? 'text-red-600 dark:text-red-400'
                    : appConfig.announcementType === 'destaque'
                    ? 'text-[#16A34A]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              />
              <div className="flex-1 min-w-0">
                {appConfig.announcementTitle && (
                  <p className="font-semibold leading-snug">{appConfig.announcementTitle}</p>
                )}
                {appConfig.announcementMessage && (
                  <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{appConfig.announcementMessage}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDismissedAnnouncementKey(announcementKey)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                aria-label="Fechar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeNav === 'home' && (
            <HomeView
              user={user}
              activities={data.activities}
              goals={data.goals}
              habits={data.habits}
              onCreateActivity={(d, draft) => openCreateActivity(d || toDateStr(), draft)}
              onEditActivity={(act) => openCreateActivity(act.date, act)}
              onToggleComplete={handleToggleActivityComplete}
              onPostponeActivity={handlePostponeActivity}
              onDeleteActivity={handleDeleteActivity}
              onToggleHabitToday={handleToggleHabitToday}
              onNavigate={setActiveNav}
              onOpenAssistant={() => setAssistantOpen(true)}
              onOpenAttachment={handleOpenAttachment}
              onOpenWorkouts={() => {
                setLibraryTab('exercicios');
                setActiveNav('library');
              }}
            />
          )}

          {activeNav === 'routine' && (
            <RoutineView
              activities={data.activities}
              onCreateActivity={(d) => openCreateActivity(d)}
              onEditActivity={(act) => openCreateActivity(act.date, act)}
              onToggleComplete={handleToggleActivityComplete}
              onPostponeActivity={handlePostponeActivity}
              onMoveActivity={handleMoveActivity}
              onDeleteActivity={handleDeleteActivity}
            />
          )}

          {activeNav === 'library' && (
            <LibraryView
              token={token}
              visualProfile={user.visualProfile}
              initialTab={libraryTab}
              books={data.books}
              videos={data.videos}
              playlists={data.videoPlaylists}
              activities={data.activities}
              goals={data.goals}
              habits={data.habits}
              onSaveBooks={(next: Book[]) => persistCollection('books', next)}
              onSaveVideos={(next: VideoItem[]) => persistCollection('videos', next)}
              onSavePlaylists={(next: string[]) => persistCollection('videoPlaylists', next)}
              onRequestDelete={requestDelete}
              onScheduleActivity={(draft) => openCreateActivity(draft.date || toDateStr(), draft)}
              onStartWorkout={(wk) => setActiveWorkout(wk)}
            />
          )}

          {activeNav === 'goals' && (
            <GoalsView
              user={user}
              goals={data.goals}
              habits={data.habits}
              finances={data.finances}
              financeCategories={data.financeCategories}
              journal={data.journal}
              onSaveGoals={(next: Goal[]) => persistCollection('goals', next)}
              onSaveHabits={(next: Habit[]) => persistCollection('habits', next)}
              onSaveFinances={(next: FinanceTransaction[]) => persistCollection('finances', next)}
              onSaveFinanceCategories={(next: string[]) => persistCollection('financeCategories', next)}
              onSaveJournal={(next: JournalEntry[]) => persistCollection('journal', next)}
              onUpdateProfile={handleUpdateProfile}
              onRequestDelete={requestDelete}
            />
          )}

          {activeNav === 'progress' && (
            <ProgressView
              activities={data.activities}
              books={data.books}
              videos={data.videos}
              goals={data.goals}
              habits={data.habits}
            />
          )}

          {activeNav === 'admin' && isAdmin && (
            <AdminView
              token={token}
              currentUser={user}
              onConfigUpdated={(cfg) => {
                setAppConfig(cfg);
                setDismissedAnnouncementKey(null);
              }}
              onRequestDelete={requestDelete}
              onToast={showToast}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              user={user}
              theme={theme}
              data={data}
              customRingtones={customRingtones}
              onRingtoneAdded={(tone) => setCustomRingtones((prev) => [tone, ...prev])}
              onRingtoneDeleted={(id) => setCustomRingtones((prev) => prev.filter((t) => t.id !== id))}
              onToggleTheme={handleToggleTheme}
              onUpdateProfile={handleUpdateProfile}
              onImportBackup={async (incoming) => {
                const res = await api.importData(token, incoming);
                setData({ ...EMPTY_DATA, ...res.data });
              }}
              onLogout={handleLogout}
              onDeleteAccount={() =>
                requestDelete(
                  'Eliminar conta permanentemente',
                  'Esta ação elimina a tua conta e todos os dados guardados no servidor sem possibilidade de recuperação.',
                  async () => {
                    try {
                      await api.deleteAccount(token);
                      setToken(null);
                      setUser(null);
                      setData(EMPTY_DATA);
                    } catch (err) {
                      showToast(err instanceof Error ? err.message : 'Não foi possível eliminar a conta.');
                    }
                  }
                )
              }
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-[#101827]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid ${
          isAdmin ? 'grid-cols-7' : 'grid-cols-6'
        } px-1`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                active ? 'text-[#16A34A]' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-0.5">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Drawers */}
      <ActivityModal
        open={activityModalOpen}
        token={token}
        initial={editingActivity}
        defaultDate={activityDefaultDate}
        defaultLeadMinutes={user.defaultLeadMinutes}
        defaultAlarmSound={user.alarmSoundEnabled}
        defaultAlarmTone={user.defaultAlarmTone || 'amanhecer'}
        books={data.books}
        videos={data.videos}
        customRingtones={customRingtones}
        onRingtoneAdded={(tone) => setCustomRingtones((prev) => [tone, ...prev])}
        onTestAlarm={triggerTestAlarm}
        onSave={handleSaveActivity}
        onClose={() => setActivityModalOpen(false)}
      />

      <AssistantPanel
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        token={token}
        user={user}
        activities={data.activities}
        goals={data.goals}
        habits={data.habits}
        books={data.books}
        messages={data.assistantHistory}
        onUpdateMessages={(next: AssistantMessage[]) => persistCollection('assistantHistory', next)}
        onApplySuggestion={handleApplySuggestion}
      />

      <WorkoutPlayerModal
        workout={activeWorkout}
        onClose={() => setActiveWorkout(null)}
        onCompleteWorkout={(wk) => {
          const today = toDateStr();
          const existing = data.activities.find(
            (a) => a.date === today && a.attachment?.type === 'workout' && a.attachment.workoutId === wk.id && !a.completed
          );
          if (existing) {
            handleToggleActivityComplete(existing.id);
          }
          showToast(`Treino concluído: ${wk.title}!`);
        }}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />

      <AlarmDialog
        alarm={activeAlarm}
        isPlaying={isPlaying}
        onStopSound={stopAlarmSound}
        onDismiss={dismissAlarm}
        onSnooze={snoozeAlarm}
        onComplete={(id) => {
          const act = data.activities.find((a) => a.id === id);
          if (act && !act.completed) handleToggleActivityComplete(id);
        }}
        onOpenAttachment={handleOpenAttachment}
      />

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 rounded-lg bg-[#101827] dark:bg-[#16A34A] text-white px-4 py-2.5 text-sm font-medium shadow-xl border border-white/10"
        >
          {toastMsg}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
