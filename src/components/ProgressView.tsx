import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { Activity, Book, Goal, Habit, LifeArea, VideoItem } from '../types';
import { AREA_CONFIG } from '../constants';
import { activityOccursOnDate, addDays, computeHabitStreak, formatShortDatePt, toDateStr } from '../utils/date';

interface ProgressViewProps {
  activities: Activity[];
  books: Book[];
  videos: VideoItem[];
  goals: Goal[];
  habits: Habit[];
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  activities,
  books,
  videos,
  goals,
  habits,
}) => {
  const [period, setPeriod] = useState<'diaria' | 'semanal' | 'mensal'>('semanal');
  const todayStr = toDateStr();

  const daysRange = period === 'diaria' ? 1 : period === 'semanal' ? 7 : 30;
  const dateList = useMemo(
    () => Array.from({ length: daysRange }, (_, i) => addDays(todayStr, i - (daysRange - 1))),
    [todayStr, daysRange]
  );

  // Real activity productivity series
  const productivitySeries = useMemo(() => {
    return dateList.map((d) => {
      const items = activities.filter((a) => activityOccursOnDate(a, d));
      const concluidas = items.filter((a) => a.completed).length;
      const pendentes = items.length - concluidas;
      return {
        data: formatShortDatePt(d),
        concluidas,
        pendentes,
      };
    });
  }, [activities, dateList]);

  // Real habit completion series
  const habitSeries = useMemo(() => {
    return dateList.map((d) => {
      const cumpridos = habits.filter((h) => h.completedDates.includes(d)).length;
      return {
        data: formatShortDatePt(d),
        cumpridos,
      };
    });
  }, [habits, dateList]);

  // Real totals in current period
  const totalScheduled = productivitySeries.reduce((s, x) => s + x.concluidas + x.pendentes, 0);
  const totalDone = productivitySeries.reduce((s, x) => s + x.concluidas, 0);
  const completionRate = totalScheduled > 0 ? Math.round((totalDone / totalScheduled) * 100) : 0;

  const totalPagesRead = useMemo(
    () => books.reduce((sum, b) => sum + b.currentPage, 0),
    [books]
  );
  const booksCompleted = useMemo(
    () => books.filter((b) => b.status === 'concluido').length,
    [books]
  );
  const videosWatched = useMemo(
    () => videos.filter((v) => v.watched).length,
    [videos]
  );
  const goalsAchieved = useMemo(
    () => goals.filter((g) => g.completed).length,
    [goals]
  );
  const exerciseFrequency = useMemo(
    () =>
      activities.filter(
        (a) => a.category === 'fisico' && a.completed && a.date >= addDays(todayStr, -29) && a.date <= todayStr
      ).length,
    [activities, todayStr]
  );

  const areaDistribution = useMemo(() => {
    const keys: LifeArea[] = ['mental', 'fisico', 'espiritual', 'profissional', 'pessoal'];
    return keys.map((k) => ({
      area: AREA_CONFIG[k].label,
      total: activities.filter((a) => a.category === k).length,
      concluidas: activities.filter((a) => a.category === k && a.completed).length,
    }));
  }, [activities]);

  const bestStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, computeHabitStreak(h, todayStr)), 0),
    [habits, todayStr]
  );

  const hasAnyData =
    activities.length > 0 || books.length > 0 || videos.length > 0 || goals.length > 0 || habits.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101827] dark:text-white tracking-tight">
            Relatórios e progresso
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Métricas reais calculadas diretamente a partir dos teus registos guardados.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 self-start">
          {([
            { id: 'diaria', label: 'Diário' },
            { id: 'semanal', label: 'Semanal (7d)' },
            { id: 'mensal', label: 'Mensal (30d)' },
          ] as const).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                period === p.id
                  ? 'bg-[#101827] dark:bg-[#16A34A] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#101827] dark:hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Real KPI Summary */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Produtividade</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#16A34A]">{completionRate}%</p>
          <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">{totalDone}/{totalScheduled} tarefas</p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Melhor sequência</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#101827] dark:text-white">{bestStreak}d</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{habits.length} hábitos ativos</p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Páginas lidas</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#101827] dark:text-white">{totalPagesRead}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{booksCompleted} livros concluídos</p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Vídeos assistidos</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#101827] dark:text-white">{videosWatched}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">de {videos.length} guardados</p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Exercícios (30d)</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#101827] dark:text-white">{exerciseFrequency}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">sessões concluídas</p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Metas alcançadas</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#16A34A]">{goalsAchieved}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">de {goals.length} registadas</p>
        </div>
      </section>

      {!hasAnyData ? (
        <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-14 text-center">
          <p className="text-sm font-medium text-[#101827] dark:text-white">Ainda não existem dados suficientes para gráficos</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Os relatórios não usam números fictícios. Assim que criares atividades, hábitos, livros, vídeos ou metas, os gráficos serão atualizados automaticamente.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Productivity Chart */}
          <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6">
            <h2 className="font-display text-sm font-semibold text-[#101827] dark:text-white mb-4">
              Execução de atividades ({period === 'diaria' ? 'hoje' : period === 'semanal' ? 'últimos 7 dias' : 'últimos 30 dias'})
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productivitySeries} margin={{ top: 8, right: 8, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="data" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#101827', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                  />
                  <Bar dataKey="concluidas" name="Concluídas" stackId="a" fill="#16A34A" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="pendentes" name="Pendentes" stackId="a" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Habits Evolution */}
          <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6">
            <h2 className="font-display text-sm font-semibold text-[#101827] dark:text-white mb-4">
              Evolução dos hábitos cumpridos
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={habitSeries} margin={{ top: 8, right: 8, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="data" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#101827', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                  />
                  <Line type="monotone" dataKey="cumpridos" name="Hábitos cumpridos" stroke="#16A34A" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Balance by Life Area */}
          <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6">
            <h2 className="font-display text-sm font-semibold text-[#101827] dark:text-white mb-4">
              Atividades por área de vida
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={areaDistribution} layout="vertical" margin={{ top: 4, right: 16, left: 12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis type="category" dataKey="area" width={88} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#101827', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                  />
                  <Bar dataKey="concluidas" name="Concluídas" fill="#16A34A" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="total" name="Total" fill="#334155" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Book Progress Breakdown */}
          <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6">
            <h2 className="font-display text-sm font-semibold text-[#101827] dark:text-white mb-4">
              Progresso dos livros
            </h2>
            {books.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-12 text-center">
                Adiciona livros na biblioteca para acompanhar o progresso de leitura.
              </p>
            ) : (
              <div className="space-y-4">
                {books.slice(0, 6).map((b) => {
                  const pct = b.totalPages > 0 ? Math.min(100, Math.round((b.currentPage / b.totalPages) * 100)) : 0;
                  return (
                    <div key={b.id}>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#101827] dark:text-white truncate">{b.title}</span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {b.currentPage}/{b.totalPages} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                        <div className="h-full rounded-full bg-[#16A34A]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
