import React, { useEffect, useState } from 'react';
import {
  Plus,
  Check,
  Bell,
  Clock,
  ArrowRight,
  MessageSquare,
  CalendarDays,
  Target,
  Edit3,
  Trash2,
  BookOpen,
  Dumbbell,
  Play,
  Youtube,
} from 'lucide-react';
import type { Activity, ActivityAttachment, Goal, Habit, LifeArea, NavSection, UserProfile } from '../types';
import { APP_IMAGES, AREA_CONFIG, PRIORITY_LABEL, getProfileImages } from '../constants';
import {
  activityOccursOnDate,
  addDays,
  computeHabitStreak,
  formatLongDatePt,
  formatShortDatePt,
  getGreetingPt,
  timeToMinutes,
  toDateStr,
} from '../utils/date';
import { SafeImage } from './SafeImage';

interface HomeViewProps {
  user: UserProfile;
  activities: Activity[];
  goals: Goal[];
  habits: Habit[];
  onCreateActivity: (defaultDate?: string, draft?: Partial<Activity>) => void;
  onEditActivity: (act: Activity) => void;
  onToggleComplete: (id: string) => void;
  onPostponeActivity: (id: string, minutes: number) => void;
  onDeleteActivity: (act: Activity) => void;
  onToggleHabitToday: (habitId: string) => void;
  onNavigate: (section: NavSection) => void;
  onOpenAssistant: () => void;
  onOpenAttachment?: (attachment: ActivityAttachment) => void;
  onOpenWorkouts?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  user,
  activities,
  goals,
  habits,
  onCreateActivity,
  onEditActivity,
  onToggleComplete,
  onPostponeActivity,
  onDeleteActivity,
  onToggleHabitToday,
  onNavigate,
  onOpenAssistant,
  onOpenAttachment,
  onOpenWorkouts,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [timelineDay, setTimelineDay] = useState<'hoje' | 'amanha'>('hoje');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayStr = toDateStr(now);
  const tomorrowStr = addDays(todayStr, 1);
  const activeDateStr = timelineDay === 'hoje' ? todayStr : tomorrowStr;
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const clockStr = now.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const greeting = getGreetingPt(now.getHours());
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;

  const todayActivities = activities
    .filter((a) => activityOccursOnDate(a, todayStr))
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const tomorrowActivities = activities
    .filter((a) => activityOccursOnDate(a, tomorrowStr))
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const shownActivities = timelineDay === 'hoje' ? todayActivities : tomorrowActivities;

  const completedCount = todayActivities.filter((a) => a.completed).length;
  const pendingCount = todayActivities.length - completedCount;
  const progressPct = todayActivities.length > 0 ? Math.round((completedCount / todayActivities.length) * 100) : 0;

  const nextActivity =
    todayActivities.find((a) => !a.completed && timeToMinutes(a.endTime) >= currentMin) ||
    todayActivities.find((a) => !a.completed) ||
    null;

  const priorityGoals = goals
    .filter((g) => !g.completed)
    .sort((a, b) => {
      const rank = { alta: 0, media: 1, baixa: 2 };
      return rank[a.priority] - rank[b.priority] || a.deadline.localeCompare(b.deadline);
    })
    .slice(0, 4);

  const summaryText =
    todayActivities.length === 0
      ? 'Ainda não tens atividades planeadas para hoje. Cria a tua primeira tarefa ou agenda já o dia de amanhã.'
      : pendingCount === 0
      ? 'Todas as atividades de hoje estão concluídas. Excelente consistência.'
      : `Tens ${pendingCount} ${pendingCount === 1 ? 'atividade pendente' : 'atividades pendentes'} e ${completedCount} ${
          completedCount === 1 ? 'concluída' : 'concluídas'
        } hoje.`;

  const profileImages = getProfileImages(user.visualProfile);

  const areaCards: Array<{ key: LifeArea; label: string; image: string; desc: string }> = [
    { key: 'fisico', label: 'Físico & Treino', image: profileImages.fisico, desc: 'Força, energia e saúde' },
    { key: 'mental', label: 'Mental & Leitura', image: profileImages.mental, desc: 'Estudo e conhecimento' },
    { key: 'espiritual', label: 'Espiritual & Calma', image: profileImages.espiritual, desc: 'Meditação e reflexão' },
    { key: 'profissional', label: 'Profissional', image: profileImages.profissional, desc: 'Foco, negócios e metas' },
  ];

  return (
    <div className="space-y-8">
      {/* Greeting & Hero Summary */}
      <section className="relative overflow-hidden rounded-2xl bg-[#101827] min-h-[220px] flex items-end">
        <SafeImage
          src={APP_IMAGES.heroWorkspace}
          alt="Ambiente de trabalho tranquilo de manhã"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#101827]/92 via-[#101827]/78 to-[#101827]/45" />

        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-slate-300 font-mono tabular-nums">
              {formatLongDatePt(todayStr)} · {clockStr}
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
              {greeting}, {firstName}
            </h1>
            <p className="mt-2 text-sm text-slate-200 leading-relaxed max-w-xl">{summaryText}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onCreateActivity(activeDateStr)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova tarefa</span>
            </button>
            <button
              type="button"
              onClick={() => onCreateActivity(tomorrowStr)}
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/25 px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <CalendarDays className="w-4 h-4" />
              <span>Agendar amanhã</span>
            </button>
            <button
              type="button"
              onClick={onOpenAssistant}
              className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Assistente</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Progresso diário</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#101827] dark:text-white tabular-nums">
            {progressPct}%
          </p>
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Concluídas hoje</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#16A34A] tabular-nums">{completedCount}</p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            de {todayActivities.length} {todayActivities.length === 1 ? 'atividade' : 'atividades'}
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Guardadas para amanhã</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#101827] dark:text-white tabular-nums">
            {tomorrowActivities.length}
          </p>
          <button
            type="button"
            onClick={() => setTimelineDay('amanha')}
            className="mt-2 text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
          >
            Ver dia {formatShortDatePt(tomorrowStr)}
          </button>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Próxima atividade</p>
          {nextActivity ? (
            <>
              <p className="mt-2 text-sm font-semibold text-[#101827] dark:text-white truncate">
                {nextActivity.title}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {nextActivity.startTime}–{nextActivity.endTime} · {AREA_CONFIG[nextActivity.category].label}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm font-semibold text-slate-500 dark:text-slate-400">Sem pendentes</p>
              <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">Agenda livre hoje</p>
            </>
          )}
        </div>
      </section>

      {/* Main Split: MEU DIA timeline + Goals/Habits/Tomorrow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* MEU DIA Timeline with Hoje | Amanhã switcher */}
        <section className="lg:col-span-8 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200/80 dark:border-slate-700/80">
            <div className="flex items-center gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white tracking-tight">
                  {timelineDay === 'hoje' ? 'Meu dia' : 'Amanhã'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {formatShortDatePt(activeDateStr)}
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#101827]">
                <button
                  type="button"
                  onClick={() => setTimelineDay('hoje')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    timelineDay === 'hoje'
                      ? 'bg-white dark:bg-[#1E293B] text-[#101827] dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-[#101827] dark:hover:text-white'
                  }`}
                >
                  Hoje ({todayActivities.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTimelineDay('amanha')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    timelineDay === 'amanha'
                      ? 'bg-white dark:bg-[#1E293B] text-[#101827] dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-[#101827] dark:hover:text-white'
                  }`}
                >
                  Amanhã ({tomorrowActivities.length})
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('routine')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#101827] dark:hover:text-white transition-colors cursor-pointer"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Ver calendário</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {shownActivities.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-[#101827] dark:text-white">
                {timelineDay === 'hoje'
                  ? 'A tua linha temporal de hoje está vazia'
                  : `Ainda não tens atividades guardadas para amanhã (${formatShortDatePt(tomorrowStr)})`}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Adiciona blocos de treino, estudo, leitura ou trabalho para organizar o teu tempo com alarmes reais.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onCreateActivity(activeDateStr)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#101827] dark:bg-[#16A34A] px-4 py-2 text-sm font-medium text-white hover:opacity-90 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{timelineDay === 'hoje' ? 'Criar atividade para hoje' : 'Criar atividade para amanhã'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAssistant}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <span>Sugerir rotina com IA</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-700/70">
              {shownActivities.map((act) => {
                const area = AREA_CONFIG[act.category];
                const isActive =
                  timelineDay === 'hoje' &&
                  !act.completed &&
                  timeToMinutes(act.startTime) <= currentMin &&
                  currentMin <= timeToMinutes(act.endTime);
                return (
                  <div
                    key={act.id}
                    className={`group flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 px-6 py-4 transition-colors ${
                      isActive
                        ? 'bg-[#16A34A]/[0.05] dark:bg-[#16A34A]/[0.08]'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="sm:w-24 shrink-0 font-mono tabular-nums text-xs">
                      <p className={`font-semibold ${isActive ? 'text-[#16A34A]' : 'text-[#101827] dark:text-slate-100'}`}>
                        {act.startTime}
                      </p>
                      <p className="text-slate-400 dark:text-slate-500">{act.endTime}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleComplete(act.id)}
                      aria-label={act.completed ? 'Marcar como pendente' : 'Marcar como concluída'}
                      className={`shrink-0 h-5 w-5 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                        act.completed
                          ? 'bg-[#16A34A] border-[#16A34A] text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-[#16A34A]'
                      }`}
                    >
                      {act.completed && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          act.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-[#101827] dark:text-white'
                        }`}
                      >
                        {act.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className={area.textClass}>{area.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>Prioridade {PRIORITY_LABEL[act.priority]}</span>
                        {act.alarmEnabled && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Bell className="w-3 h-3" />
                              <span className="font-mono tabular-nums">{act.alarmTime}</span>
                            </span>
                          </>
                        )}
                        {isActive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#16A34A] font-medium">Em curso</span>
                          </>
                        )}
                      </div>
                      {act.attachment && (
                        <div className="mt-1.5">
                          {act.attachment.type === 'video' && act.attachment.videoUrl ? (
                            <a
                              href={act.attachment.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-red-600 dark:text-red-400 hover:underline"
                            >
                              <Youtube className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate max-w-[240px]">
                                Assistir: {act.attachment.videoTitle || 'Vídeo do YouTube'}
                              </span>
                            </a>
                          ) : act.attachment.type === 'book' ? (
                            <button
                              type="button"
                              onClick={() => onOpenAttachment?.(act.attachment!)}
                              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate max-w-[240px]">
                                Livro: {act.attachment.bookTitle || 'Leitura'}
                              </span>
                            </button>
                          ) : act.attachment.type === 'workout' ? (
                            <button
                              type="button"
                              onClick={() => onOpenAttachment?.(act.attachment!)}
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#16A34A] hover:underline cursor-pointer"
                            >
                              <Play className="w-3 h-3 shrink-0" />
                              <span className="truncate max-w-[240px]">
                                Iniciar treino: {act.attachment.workoutTitle} ({act.attachment.workoutDurationMin} min)
                              </span>
                            </button>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0 sm:opacity-70 sm:group-hover:opacity-100 transition-opacity">
                      {!act.completed && (
                        <button
                          type="button"
                          onClick={() => onPostponeActivity(act.id, 30)}
                          title="Adiar 30 minutos"
                          className="p-1.5 rounded-md text-slate-500 hover:text-[#101827] dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditActivity(act)}
                        title="Editar"
                        className="p-1.5 rounded-md text-slate-500 hover:text-[#101827] dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteActivity(act)}
                        title="Eliminar"
                        className="p-1.5 rounded-md text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-6">
          {/* Tomorrow Planning Card with Real Photo */}
          <section className="relative overflow-hidden rounded-xl bg-[#101827] text-white">
            <SafeImage
              src={APP_IMAGES.morningPlanning}
              alt="Mãos a planear o dia num caderno"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101827]/95 via-[#101827]/82 to-[#101827]/65" />
            <div className="relative z-10 p-6">
              <p className="text-xs text-slate-300 font-mono tabular-nums">{formatShortDatePt(tomorrowStr)}</p>
              <h3 className="mt-1 font-display text-base font-semibold">Planeamento para amanhã</h3>
              {tomorrowActivities.length === 0 ? (
                <p className="mt-1.5 text-xs text-slate-200 leading-relaxed">
                  Amanhã ainda não tem atividades agendadas. Adiciona manualmente ou pede sugestões ao assistente.
                </p>
              ) : (
                <ul className="mt-3 space-y-1.5">
                  {tomorrowActivities.slice(0, 3).map((act) => (
                    <li key={act.id} className="text-xs text-slate-100 flex items-center gap-2 truncate">
                      <span className="font-mono text-[#4ADE80] tabular-nums shrink-0">{act.startTime}</span>
                      <span className="truncate">{act.title}</span>
                    </li>
                  ))}
                  {tomorrowActivities.length > 3 && (
                    <li className="text-[11px] text-slate-300 font-mono">
                      +{tomorrowActivities.length - 3} atividades agendadas
                    </li>
                  )}
                </ul>
              )}
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onCreateActivity(tomorrowStr)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Criar atividade para amanhã</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAssistant}
                  className="w-full rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm py-2 text-xs font-medium text-white transition-colors cursor-pointer"
                >
                  Preparar amanhã com assistente
                </button>
              </div>
            </div>
          </section>

          <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">
                Objetivos prioritários
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#101827] dark:hover:text-white cursor-pointer"
              >
                Gerir
              </button>
            </div>
            {priorityGoals.length === 0 ? (
              <div className="text-center py-5">
                <Target className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">Sem metas ativas definidas.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('goals')}
                  className="mt-2 text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
                >
                  Definir primeira meta
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {priorityGoals.map((g) => {
                  const pct = g.targetValue > 0 ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100)) : 0;
                  return (
                    <div key={g.id}>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-medium text-[#101827] dark:text-white truncate">{g.title}</p>
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {pct}%
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {AREA_CONFIG[g.area].label} · Prazo {formatShortDatePt(g.deadline)}
                      </p>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                        <div className="h-full rounded-full bg-[#16A34A]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">
                Hábitos de hoje
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#101827] dark:hover:text-white cursor-pointer"
              >
                Ver todos
              </button>
            </div>
            {habits.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-3 text-center">
                Cria hábitos recorrentes para acompanhar sequências diárias.
              </p>
            ) : (
              <div className="space-y-2.5">
                {habits.slice(0, 5).map((h) => {
                  const doneToday = h.completedDates.includes(todayStr);
                  const streak = computeHabitStreak(h, todayStr);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onToggleHabitToday(h.id)}
                      className="w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 border border-slate-200/80 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`shrink-0 h-5 w-5 rounded-md border flex items-center justify-center ${
                            doneToday
                              ? 'bg-[#16A34A] border-[#16A34A] text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {doneToday && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span
                          className={`text-sm truncate ${
                            doneToday ? 'text-slate-400 line-through' : 'text-[#101827] dark:text-white font-medium'
                          }`}
                        >
                          {h.title}
                        </span>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {streak}d
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Realistic Photography: 4 Development Pillars right on Home */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#101827] dark:text-white tracking-tight">
              Desenvolvimento pessoal
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Escolhe uma área para agendar rapidamente uma atividade para hoje ou amanhã
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {onOpenWorkouts && (
              <button
                type="button"
                onClick={onOpenWorkouts}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A]/12 hover:bg-[#16A34A]/20 px-3 py-1.5 text-xs font-semibold text-[#15803D] dark:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Dumbbell className="w-3.5 h-3.5" />
                <span>Treinos rápidos</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#101827] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Ver biblioteca</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {areaCards.map((card) => {
            const total = activities.filter((a) => a.category === card.key).length;
            const done = activities.filter((a) => a.category === card.key && a.completed).length;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onCreateActivity(activeDateStr, { category: card.key })}
                className="group relative overflow-hidden rounded-xl aspect-[4/3] bg-[#101827] text-left cursor-pointer"
              >
                <SafeImage
                  src={card.image}
                  alt={card.label}
                  className="absolute inset-0 w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#101827]/92 via-[#101827]/35 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-[11px] text-slate-200 font-mono tabular-nums">
                    {done}/{total} concluídas
                  </p>
                  <h3 className="mt-0.5 font-display text-base font-bold text-white">{card.label}</h3>
                  <p className="text-xs text-slate-200/90 mt-0.5">{card.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
