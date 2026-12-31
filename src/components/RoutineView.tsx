import React, { useMemo, useState } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Check,
  Bell,
  Clock,
  CalendarArrowUp,
  Edit3,
  Trash2,
  X,
} from 'lucide-react';
import type { Activity, LifeArea } from '../types';
import { AREA_CONFIG, PRIORITY_LABEL, REPEAT_LABEL } from '../constants';
import {
  activityOccursOnDate,
  addDays,
  formatLongDatePt,
  formatShortDatePt,
  getMonthGrid,
  getWeekDates,
  parseDateStr,
  timeToMinutes,
  toDateStr,
} from '../utils/date';

interface RoutineViewProps {
  activities: Activity[];
  onCreateActivity: (defaultDate?: string) => void;
  onEditActivity: (act: Activity) => void;
  onToggleComplete: (id: string) => void;
  onPostponeActivity: (id: string, minutes: number) => void;
  onMoveActivity: (id: string, targetDate: string) => void;
  onDeleteActivity: (act: Activity) => void;
}

const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

export const RoutineView: React.FC<RoutineViewProps> = ({
  activities,
  onCreateActivity,
  onEditActivity,
  onToggleComplete,
  onPostponeActivity,
  onMoveActivity,
  onDeleteActivity,
}) => {
  const [viewMode, setViewMode] = useState<'dia' | 'semana' | 'mes'>('dia');
  const [selectedDate, setSelectedDate] = useState(() => toDateStr());
  const [areaFilter, setAreaFilter] = useState<'todas' | LifeArea>('todas');
  const [statusFilter, setStatusFilter] = useState<'todas' | 'pendentes' | 'concluidas'>('todas');
  const [movingActivity, setMovingActivity] = useState<Activity | null>(null);
  const [moveTargetDate, setMoveTargetDate] = useState(() => addDays(toDateStr(), 1));

  const todayStr = toDateStr();

  const shiftDate = (dir: -1 | 1) => {
    if (viewMode === 'dia') {
      setSelectedDate((d) => addDays(d, dir));
    } else if (viewMode === 'semana') {
      setSelectedDate((d) => addDays(d, dir * 7));
    } else {
      const cur = parseDateStr(selectedDate);
      cur.setMonth(cur.getMonth() + dir);
      setSelectedDate(toDateStr(cur));
    }
  };

  const filteredActivities = useMemo(() => {
    return activities.filter((a) => {
      if (areaFilter !== 'todas' && a.category !== areaFilter) return false;
      if (statusFilter === 'pendentes' && a.completed) return false;
      if (statusFilter === 'concluidas' && !a.completed) return false;
      return true;
    });
  }, [activities, areaFilter, statusFilter]);

  const dayList = useMemo(() => {
    return filteredActivities
      .filter((a) => activityOccursOnDate(a, selectedDate))
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [filteredActivities, selectedDate]);

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const parsedSel = parseDateStr(selectedDate);
  const monthCells = useMemo(
    () => getMonthGrid(parsedSel.getFullYear(), parsedSel.getMonth()),
    [parsedSel.getFullYear(), parsedSel.getMonth()]
  );

  const monthHeading = new Intl.DateTimeFormat('pt-PT', { month: 'long', year: 'numeric' }).format(parsedSel);

  return (
    <div className="space-y-6">
      {/* Header & controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101827] dark:text-white tracking-tight">
            Minha rotina
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Organiza atividades por horário, repetições e alarmes em vista diária, semanal e mensal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onCreateActivity(selectedDate)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#101827] dark:bg-[#16A34A] hover:bg-[#1E293B] dark:hover:bg-[#15803D] px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nova atividade</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#101827]">
            {(['dia', 'semana', 'mes'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === m
                    ? 'bg-white dark:bg-[#1E293B] text-[#101827] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#101827] dark:hover:text-white'
                }`}
              >
                {m === 'dia' ? 'Diário' : m === 'semana' ? 'Semanal' : 'Mensal'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 ml-1">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap cursor-pointer ${
                selectedDate === todayStr
                  ? 'border-[#16A34A] text-[#16A34A] bg-[#16A34A]/5'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(todayStr, 1))}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap cursor-pointer ${
                selectedDate === addDays(todayStr, 1)
                  ? 'border-[#16A34A] text-[#16A34A] bg-[#16A34A]/5'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Amanhã
            </button>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Seguinte"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value as 'todas' | LifeArea)}
            aria-label="Filtrar por categoria"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200"
          >
            <option value="todas">Todas as categorias</option>
            {(Object.keys(AREA_CONFIG) as LifeArea[]).map((k) => (
              <option key={k} value={k}>
                {AREA_CONFIG[k].label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'todas' | 'pendentes' | 'concluidas')}
            aria-label="Filtrar por estado"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200"
          >
            <option value="todas">Todos os estados</option>
            <option value="pendentes">Pendentes</option>
            <option value="concluidas">Concluídas</option>
          </select>
        </div>
      </div>

      {/* View Content */}
      {viewMode === 'dia' && (
        <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">
              {formatLongDatePt(selectedDate)}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {dayList.length} {dayList.length === 1 ? 'atividade' : 'atividades'}
            </span>
          </div>

          {dayList.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-[#101827] dark:text-white">Sem atividades para este dia</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Cria uma nova atividade ou muda a data para consultar outros dias.
              </p>
              <button
                type="button"
                onClick={() => onCreateActivity(selectedDate)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#101827] dark:bg-[#16A34A] px-4 py-2 text-sm font-medium text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Agendar atividade</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-700/70">
              {dayList.map((act) => {
                const area = AREA_CONFIG[act.category];
                return (
                  <div
                    key={act.id}
                    className="flex flex-col md:flex-row md:items-start gap-4 px-6 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="md:w-28 shrink-0 font-mono tabular-nums text-xs pt-0.5">
                      <p className="font-semibold text-[#101827] dark:text-white">{act.startTime}</p>
                      <p className="text-slate-400 dark:text-slate-500">{act.endTime}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleComplete(act.id)}
                      className={`shrink-0 mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                        act.completed
                          ? 'bg-[#16A34A] border-[#16A34A] text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-[#16A34A]'
                      }`}
                      aria-label="Alternar conclusão"
                    >
                      {act.completed && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-semibold ${
                          act.completed ? 'line-through text-slate-400' : 'text-[#101827] dark:text-white'
                        }`}
                      >
                        {act.title}
                      </p>
                      {act.description && (
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{act.description}</p>
                      )}
                      {act.notes && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Notas: {act.notes}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className={area.textClass}>{area.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>Prioridade {PRIORITY_LABEL[act.priority]}</span>
                        {act.repeat !== 'nenhuma' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{REPEAT_LABEL[act.repeat]}</span>
                          </>
                        )}
                        {act.alarmEnabled && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Bell className="w-3 h-3 text-[#16A34A]" />
                              <span className="font-mono tabular-nums">{act.alarmTime}</span>
                              {act.leadMinutes > 0 && <span>({act.leadMinutes}m antes)</span>}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!act.completed && (
                        <button
                          type="button"
                          onClick={() => onPostponeActivity(act.id, 30)}
                          title="Adiar 30 min"
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMovingActivity(act);
                          setMoveTargetDate(addDays(act.date, 1));
                        }}
                        title="Transferir para outro dia"
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                      >
                        <CalendarArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditActivity(act)}
                        title="Editar"
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteActivity(act)}
                        title="Eliminar"
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 dark:text-slate-400 dark:hover:text-red-400 cursor-pointer"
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
      )}

      {viewMode === 'semana' && (
        <section className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDates.map((d, idx) => {
            const list = filteredActivities
              .filter((a) => activityOccursOnDate(a, d))
              .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
            const isToday = d === todayStr;
            const isSelected = d === selectedDate;
            return (
              <div
                key={d}
                className={`rounded-xl border bg-white dark:bg-[#1E293B] p-3 min-h-[240px] flex flex-col ${
                  isSelected
                    ? 'border-[#16A34A]'
                    : 'border-slate-200/80 dark:border-slate-700/80'
                }`}
              >
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-700/70">
                  <button
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className="text-left cursor-pointer"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {d === addDays(todayStr, 1) ? 'Amanhã' : WEEKDAY_LABELS[idx]}
                    </p>
                    <p
                      className={`font-display text-base font-bold tabular-nums ${
                        isToday ? 'text-[#16A34A]' : 'text-[#101827] dark:text-white'
                      }`}
                    >
                      {formatShortDatePt(d)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCreateActivity(d)}
                    title={`Agendar atividade para ${formatShortDatePt(d)}`}
                    className="p-1 rounded-md text-slate-400 hover:text-[#16A34A] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label={`Adicionar atividade em ${d}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2 flex-1">
                  {list.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => onEditActivity(act)}
                      className={`w-full text-left rounded-lg px-2.5 py-2 border border-slate-100 dark:border-slate-700/70 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                        act.completed ? 'opacity-55' : ''
                      }`}
                    >
                      <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {act.startTime}
                      </p>
                      <p
                        className={`text-xs font-medium mt-0.5 line-clamp-2 ${
                          act.completed ? 'line-through text-slate-400' : 'text-[#101827] dark:text-white'
                        }`}
                      >
                        {act.title}
                      </p>
                    </button>
                  ))}
                  {list.length === 0 && (
                    <p className="text-xs text-slate-400 dark:text-slate-500 pt-2">Livre</p>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {viewMode === 'mes' && (
        <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-700/80">
            <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white capitalize">
              {monthHeading}
            </h2>
          </div>
          <div className="grid grid-cols-7 border-b border-slate-200/80 dark:border-slate-700/80">
            {WEEKDAY_LABELS.map((lbl) => (
              <div key={lbl} className="px-2 py-2.5 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                {lbl}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-700/60">
            {monthCells.map((cell) => {
              const items = filteredActivities.filter((a) => activityOccursOnDate(a, cell.date));
              const isToday = cell.date === todayStr;
              const isSel = cell.date === selectedDate;
              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => {
                    setSelectedDate(cell.date);
                    setViewMode('dia');
                  }}
                  className={`min-h-[82px] sm:min-h-[100px] p-2 text-left flex flex-col hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer ${
                    !cell.inMonth ? 'opacity-40' : ''
                  } ${isSel ? 'bg-[#16A34A]/[0.06]' : ''}`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-mono tabular-nums ${
                      isToday
                        ? 'bg-[#16A34A] text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {parseDateStr(cell.date).getDate()}
                  </span>
                  <div className="mt-1 space-y-1 w-full">
                    {items.slice(0, 2).map((a) => (
                      <div
                        key={a.id}
                        className="truncate text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700/70 text-[#101827] dark:text-slate-200"
                      >
                        <span className="font-mono text-[10px] mr-1">{a.startTime}</span>
                        {a.title}
                      </div>
                    ))}
                    {items.length > 2 && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 px-1 font-mono">
                        +{items.length - 2} mais
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Move to another day modal */}
      {movingActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setMovingActivity(null)}>
          <div
            className="w-full max-w-sm rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-[#101827] dark:text-white">
                Transferir para outro dia
              </h3>
              <button type="button" onClick={() => setMovingActivity(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-3 truncate">{movingActivity.title}</p>
            <input
              type="date"
              value={moveTargetDate}
              onChange={(e) => setMoveTargetDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMovingActivity(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onMoveActivity(movingActivity.id, moveTargetDate);
                  setMovingActivity(null);
                }}
                className="rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-4 py-2 text-sm font-medium text-white cursor-pointer"
              >
                Transferir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
