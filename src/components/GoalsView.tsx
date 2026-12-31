import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Check, Trash2, Flame, Target, Wallet, BookText, X } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type {
  FinanceTransaction,
  Goal,
  GoalHorizon,
  Habit,
  JournalEntry,
  LifeArea,
  Priority,
  UserProfile,
} from '../types';
import { AREA_CONFIG, HORIZON_LABEL, PRIORITY_LABEL, formatCurrency } from '../constants';
import { addDays, computeHabitStreak, formatLongDatePt, formatShortDatePt, genId, toDateStr } from '../utils/date';

interface GoalsViewProps {
  user: UserProfile;
  goals: Goal[];
  habits: Habit[];
  finances: FinanceTransaction[];
  financeCategories: string[];
  journal: JournalEntry[];
  onSaveGoals: (next: Goal[]) => void;
  onSaveHabits: (next: Habit[]) => void;
  onSaveFinances: (next: FinanceTransaction[]) => void;
  onSaveFinanceCategories: (next: string[]) => void;
  onSaveJournal: (next: JournalEntry[]) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onRequestDelete: (title: string, message: string, onConfirm: () => void) => void;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  user,
  goals,
  habits,
  finances,
  financeCategories,
  journal,
  onSaveGoals,
  onSaveHabits,
  onSaveFinances,
  onSaveFinanceCategories,
  onSaveJournal,
  onUpdateProfile,
  onRequestDelete,
}) => {
  const [tab, setTab] = useState<'metas' | 'habitos' | 'financas' | 'diario'>('metas');
  const todayStr = toDateStr();

  // Goals state
  const [horizonFilter, setHorizonFilter] = useState<'todas' | GoalHorizon>('todas');
  const [goalModal, setGoalModal] = useState(false);
  const [gTitle, setGTitle] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gHorizon, setGHorizon] = useState<GoalHorizon>('mensal');
  const [gArea, setGArea] = useState<LifeArea>('profissional');
  const [gDeadline, setGDeadline] = useState(() => addDays(toDateStr(), 30));
  const [gTarget, setGTarget] = useState(10);
  const [gCurrent, setGCurrent] = useState(0);
  const [gUnit, setGUnit] = useState('unidades');
  const [gPriority, setGPriority] = useState<Priority>('alta');

  // Habits state
  const [habitTitle, setHabitTitle] = useState('');
  const [habitArea, setHabitArea] = useState<LifeArea>('fisico');
  const [habitFreq, setHabitFreq] = useState<Habit['frequency']>('diario');

  // Finance state
  const [fType, setFType] = useState<FinanceTransaction['type']>('despesa');
  const [fTitle, setFTitle] = useState('');
  const [fAmount, setFAmount] = useState('');
  const [fCategory, setFCategory] = useState(financeCategories[0] || 'Outros');
  const [fDate, setFDate] = useState(() => toDateStr());
  const [fNote, setFNote] = useState('');
  const [newCat, setNewCat] = useState('');
  const [budgetInput, setBudgetInput] = useState(String(user.monthlyBudget || 0));

  // Journal state
  const [journalDate, setJournalDate] = useState(() => toDateStr());
  const existingEntry = journal.find((j) => j.date === journalDate);
  const [didToday, setDidToday] = useState(existingEntry?.didToday || '');
  const [learned, setLearned] = useState(existingEntry?.learned || '');
  const [wentWell, setWentWell] = useState(existingEntry?.wentWell || '');
  const [toImprove, setToImprove] = useState(existingEntry?.toImprove || '');
  const [tomorrowGoals, setTomorrowGoals] = useState(existingEntry?.tomorrowGoals || '');
  const [journalSavedToast, setJournalSavedToast] = useState(false);

  const selectJournalDate = (d: string) => {
    setJournalDate(d);
    const found = journal.find((j) => j.date === d);
    setDidToday(found?.didToday || '');
    setLearned(found?.learned || '');
    setWentWell(found?.wentWell || '');
    setToImprove(found?.toImprove || '');
    setTomorrowGoals(found?.tomorrowGoals || '');
  };

  useEffect(() => {
    setBudgetInput(String(user.monthlyBudget || 0));
  }, [user.monthlyBudget]);

  useEffect(() => {
    const found = journal.find((j) => j.date === journalDate);
    setDidToday(found?.didToday || '');
    setLearned(found?.learned || '');
    setWentWell(found?.wentWell || '');
    setToImprove(found?.toImprove || '');
    setTomorrowGoals(found?.tomorrowGoals || '');
  }, [journal, journalDate]);

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim()) return;
    const target = Math.max(1, Number(gTarget) || 1);
    const current = Math.max(0, Number(gCurrent) || 0);
    const next: Goal = {
      id: genId(),
      title: gTitle.trim(),
      description: gDesc.trim(),
      horizon: gHorizon,
      area: gArea,
      deadline: gDeadline,
      targetValue: target,
      currentValue: current,
      unit: gUnit.trim() || 'unidades',
      priority: gPriority,
      completed: current >= target,
      completedAt: current >= target ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString(),
    };
    onSaveGoals([next, ...goals]);
    setGTitle('');
    setGDesc('');
    setGCurrent(0);
    setGoalModal(false);
  };

  const handleIncrementGoal = (goal: Goal, delta: number) => {
    const updated = Math.max(0, Math.min(goal.targetValue, goal.currentValue + delta));
    const completed = updated >= goal.targetValue;
    onSaveGoals(
      goals.map((g) =>
        g.id === goal.id
          ? { ...g, currentValue: updated, completed, completedAt: completed ? new Date().toISOString() : undefined }
          : g
      )
    );
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;
    const next: Habit = {
      id: genId(),
      title: habitTitle.trim(),
      area: habitArea,
      frequency: habitFreq,
      completedDates: [],
      createdAt: new Date().toISOString(),
    };
    onSaveHabits([next, ...habits]);
    setHabitTitle('');
  };

  const toggleHabitDate = (habitId: string, d: string) => {
    onSaveHabits(
      habits.map((h) => {
        if (h.id !== habitId) return h;
        const has = h.completedDates.includes(d);
        return {
          ...h,
          completedDates: has ? h.completedDates.filter((x) => x !== d) : [...h.completedDates, d].sort(),
        };
      })
    );
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(fAmount);
    if (!fTitle.trim() || !Number.isFinite(amount) || amount <= 0) return;
    const tx: FinanceTransaction = {
      id: genId(),
      type: fType,
      title: fTitle.trim(),
      amount,
      category: fCategory || 'Outros',
      date: fDate,
      note: fNote.trim(),
      createdAt: new Date().toISOString(),
    };
    onSaveFinances([tx, ...finances].sort((a, b) => b.date.localeCompare(a.date)));
    setFTitle('');
    setFAmount('');
    setFNote('');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const c = newCat.trim();
    if (!c || financeCategories.includes(c)) return;
    onSaveFinanceCategories([...financeCategories, c]);
    setFCategory(c);
    setNewCat('');
  };

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: JournalEntry = {
      id: existingEntry?.id || genId(),
      date: journalDate,
      didToday: didToday.trim(),
      learned: learned.trim(),
      wentWell: wentWell.trim(),
      toImprove: toImprove.trim(),
      tomorrowGoals: tomorrowGoals.trim(),
      updatedAt: new Date().toISOString(),
    };
    const filtered = journal.filter((j) => j.date !== journalDate);
    onSaveJournal([entry, ...filtered].sort((a, b) => b.date.localeCompare(a.date)));
    setJournalSavedToast(true);
    setTimeout(() => setJournalSavedToast(false), 2500);
  };

  // Financial aggregations for current month
  const currentMonthPrefix = todayStr.slice(0, 7);
  const monthTx = useMemo(
    () => finances.filter((t) => t.date.startsWith(currentMonthPrefix)),
    [finances, currentMonthPrefix]
  );
  const totalIncome = useMemo(
    () => monthTx.filter((t) => t.type === 'receita').reduce((s, t) => s + t.amount, 0),
    [monthTx]
  );
  const totalExpense = useMemo(
    () => monthTx.filter((t) => t.type === 'despesa').reduce((s, t) => s + t.amount, 0),
    [monthTx]
  );
  const totalSavings = useMemo(
    () => monthTx.filter((t) => t.type === 'poupanca').reduce((s, t) => s + t.amount, 0),
    [monthTx]
  );
  const balance = totalIncome - totalExpense - totalSavings;
  const budgetPct = user.monthlyBudget > 0 ? Math.min(100, Math.round((totalExpense / user.monthlyBudget) * 100)) : 0;

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    monthTx
      .filter((t) => t.type === 'despesa')
      .forEach((t) => map.set(t.category, (map.get(t.category) || 0) + t.amount));
    return Array.from(map.entries())
      .map(([name, valor]) => ({ name, valor: Number(valor.toFixed(2)) }))
      .sort((a, b) => b.valor - a.valor);
  }, [monthTx]);

  const last7Days = Array.from({ length: 7 }, (_, i) => addDays(todayStr, i - 6));
  const filteredGoals = goals.filter((g) => horizonFilter === 'todas' || g.horizon === horizonFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101827] dark:text-white tracking-tight">
            Objetivos e gestão pessoal
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Metas por horizonte, hábitos recorrentes, finanças pessoais e diário privado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 self-start">
          {[
            { id: 'metas' as const, label: 'Metas' },
            { id: 'habitos' as const, label: 'Hábitos' },
            { id: 'financas' as const, label: 'Finanças' },
            { id: 'diario' as const, label: 'Diário' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-[#101827] dark:bg-[#16A34A] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#101827] dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* METAS TAB */}
      {tab === 'metas' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['todas', 'diaria', 'semanal', 'mensal', 'anual'] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizonFilter(h)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    horizonFilter === h
                      ? 'bg-[#101827] dark:bg-white text-white dark:text-[#101827]'
                      : 'bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {h === 'todas' ? 'Todas' : HORIZON_LABEL[h]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setGoalModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#101827] dark:bg-[#16A34A] px-4 py-2 text-sm font-medium text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova meta</span>
            </button>
          </div>

          {filteredGoals.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-14 text-center">
              <Target className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-[#101827] dark:text-white">Nenhuma meta registada</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Define metas diárias, semanais, mensais ou anuais com prazos claros.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGoals.map((g) => {
                const pct = g.targetValue > 0 ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100)) : 0;
                return (
                  <article
                    key={g.id}
                    className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {HORIZON_LABEL[g.horizon]} · {AREA_CONFIG[g.area].label} · Prioridade {PRIORITY_LABEL[g.priority]}
                          </p>
                          <h3 className={`mt-1 font-display text-base font-semibold ${g.completed ? 'line-through text-slate-400' : 'text-[#101827] dark:text-white'}`}>
                            {g.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onRequestDelete('Eliminar meta', `Remover a meta "${g.title}"?`, () =>
                              onSaveGoals(goals.filter((x) => x.id !== g.id))
                            )
                          }
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label="Eliminar meta"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {g.description && <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{g.description}</p>}
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                        <span className="text-slate-500 dark:text-slate-400">
                          {g.currentValue} / {g.targetValue} {g.unit} · Prazo {formatShortDatePt(g.deadline)}
                        </span>
                        <span className="font-semibold text-[#16A34A]">{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                        <div className="h-full rounded-full bg-[#16A34A] transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleIncrementGoal(g, -1)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => handleIncrementGoal(g, 1)}
                          className="rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-3 py-1 text-xs font-medium text-white cursor-pointer"
                        >
                          +1 {g.unit}
                        </button>
                        {!g.completed && (
                          <button
                            type="button"
                            onClick={() => handleIncrementGoal(g, g.targetValue - g.currentValue)}
                            className="ml-auto text-xs font-medium text-slate-500 hover:text-[#16A34A] cursor-pointer"
                          >
                            Concluir meta
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* HABITOS TAB */}
      {tab === 'habitos' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddHabit}
            className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5 grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <input
              type="text"
              required
              value={habitTitle}
              onChange={(e) => setHabitTitle(e.target.value)}
              placeholder="Novo hábito recorrente (ex.: Treinar 45 min, Ler 20 págs., Meditar)"
              className="sm:col-span-6 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm text-[#101827] dark:text-white"
            />
            <select
              value={habitArea}
              onChange={(e) => setHabitArea(e.target.value as LifeArea)}
              className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white"
            >
              {(Object.keys(AREA_CONFIG) as LifeArea[]).map((k) => (
                <option key={k} value={k}>
                  {AREA_CONFIG[k].label}
                </option>
              ))}
            </select>
            <select
              value={habitFreq}
              onChange={(e) => setHabitFreq(e.target.value as Habit['frequency'])}
              className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white"
            >
              <option value="diario">Diário</option>
              <option value="dias_uteis">Dias úteis</option>
              <option value="semanal">Semanal</option>
            </select>
            <button
              type="submit"
              className="sm:col-span-2 rounded-lg bg-[#101827] dark:bg-[#16A34A] px-4 py-2 text-sm font-medium text-white cursor-pointer"
            >
              Adicionar
            </button>
          </form>

          {habits.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-14 text-center">
              <Flame className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-[#101827] dark:text-white">Ainda não tens hábitos criados</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Pequenas ações diárias criam sequências reais de evolução.
              </p>
            </div>
          ) : (
            <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-3">Hábito</th>
                    {last7Days.map((d) => (
                      <th key={d} className={`px-2 py-3 text-center font-mono tabular-nums ${d === todayStr ? 'text-[#16A34A] font-semibold' : ''}`}>
                        {formatShortDatePt(d)}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-right">Sequência</th>
                    <th className="px-3 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {habits.map((h) => {
                    const streak = computeHabitStreak(h, todayStr);
                    return (
                      <tr key={h.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-5 py-3.5">
                          <p className="text-sm font-medium text-[#101827] dark:text-white">{h.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{AREA_CONFIG[h.area].label}</p>
                        </td>
                        {last7Days.map((d) => {
                          const done = h.completedDates.includes(d);
                          return (
                            <td key={d} className="px-2 py-3.5 text-center">
                              <button
                                type="button"
                                onClick={() => toggleHabitDate(h.id, d)}
                                className={`mx-auto h-7 w-7 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                                  done
                                    ? 'bg-[#16A34A] border-[#16A34A] text-white'
                                    : 'border-slate-300 dark:border-slate-600 hover:border-[#16A34A]'
                                }`}
                                aria-label={`Marcar ${h.title} em ${d}`}
                              >
                                {done && <Check className="w-4 h-4" />}
                              </button>
                            </td>
                          );
                        })}
                        <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-[#101827] dark:text-white">
                          {streak} {streak === 1 ? 'dia' : 'dias'}
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onRequestDelete('Eliminar hábito', `Remover o hábito "${h.title}" e o histórico?`, () =>
                                onSaveHabits(habits.filter((x) => x.id !== h.id))
                              )
                            }
                            className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            aria-label="Eliminar hábito"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* FINANCAS TAB */}
      {tab === 'financas' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Receitas do mês</p>
              <p className="mt-2 font-display text-xl font-bold tabular-nums text-[#16A34A]">
                {formatCurrency(totalIncome, user.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Despesas do mês</p>
              <p className="mt-2 font-display text-xl font-bold tabular-nums text-[#101827] dark:text-white">
                {formatCurrency(totalExpense, user.currency)}
              </p>
              <div className="mt-2 h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                <div
                  className={`h-full rounded-full ${budgetPct >= 95 ? 'bg-red-500' : budgetPct >= 75 ? 'bg-amber-500' : 'bg-[#16A34A]'}`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">{budgetPct}% do orçamento</p>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Poupanças</p>
              <p className="mt-2 font-display text-xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
                {formatCurrency(totalSavings, user.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Saldo líquido</p>
              <p className={`mt-2 font-display text-xl font-bold tabular-nums ${balance >= 0 ? 'text-[#101827] dark:text-white' : 'text-red-600 dark:text-red-400'}`}>
                {formatCurrency(balance, user.currency)}
              </p>
            </div>
          </div>

          {/* Add transaction + Budget & category */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddTransaction}
              className="lg:col-span-8 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5 space-y-4"
            >
              <h2 className="font-display text-sm font-semibold text-[#101827] dark:text-white">Registar movimento</h2>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#101827]">
                {([
                  { id: 'receita', label: 'Receita' },
                  { id: 'despesa', label: 'Despesa' },
                  { id: 'poupanca', label: 'Poupança' },
                ] as const).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFType(t.id)}
                    className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      fType === t.id
                        ? 'bg-white dark:bg-[#1E293B] text-[#101827] dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required type="text" value={fTitle} onChange={(e) => setFTitle(e.target.value)} placeholder="Descrição (ex.: Supermercado)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
                <input required type="number" step="0.01" min="0.01" value={fAmount} onChange={(e) => setFAmount(e.target.value)} placeholder={`Valor (${user.currency})`} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white" />
                <select value={fCategory} onChange={(e) => setFCategory(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white">
                  {financeCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white" />
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input type="text" value={fNote} onChange={(e) => setFNote(e.target.value)} placeholder="Nota opcional" className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
                <button type="submit" className="rounded-lg bg-[#101827] dark:bg-[#16A34A] px-5 py-2 text-sm font-medium text-white cursor-pointer whitespace-nowrap">
                  Registar
                </button>
              </div>
            </form>

            <div className="lg:col-span-4 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5 space-y-5">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#101827] dark:text-white mb-2">Orçamento mensal</h3>
                <div className="flex gap-2">
                  <input type="number" min={0} value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white" />
                  <button
                    type="button"
                    onClick={() => onUpdateProfile({ monthlyBudget: Math.max(0, Number(budgetInput) || 0) })}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Guardar
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-700/70">
                <h3 className="font-display text-sm font-semibold text-[#101827] dark:text-white mb-2">Nova categoria</h3>
                <form onSubmit={handleAddCategory} className="flex gap-2">
                  <input type="text" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="Ex.: Subscrições" className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
                  <button type="submit" className="rounded-lg bg-[#16A34A] px-3 py-2 text-xs font-medium text-white cursor-pointer">
                    Criar
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Real Chart */}
          {expenseByCategory.length > 0 && (
            <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6">
              <h2 className="font-display text-sm font-semibold text-[#101827] dark:text-white mb-4">
                Despesas por categoria (mês atual)
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={expenseByCategory} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val), user.currency)}
                      contentStyle={{ backgroundColor: '#101827', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    />
                    <Bar dataKey="valor" fill="#16A34A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {/* History Table */}
          <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-700/80">
              <h2 className="font-display text-sm font-semibold text-[#101827] dark:text-white">Histórico financeiro</h2>
            </div>
            {finances.length === 0 ? (
              <div className="p-12 text-center">
                <Wallet className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">Sem movimentos financeiros registados.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-700/70 text-xs text-slate-500 dark:text-slate-400">
                      <th className="px-6 py-3">Data</th>
                      <th className="px-4 py-3">Descrição</th>
                      <th className="px-4 py-3">Categoria</th>
                      <th className="px-4 py-3">Tipo</th>
                      <th className="px-6 py-3 text-right">Valor</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {finances.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-6 py-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">{tx.date}</td>
                        <td className="px-4 py-3 font-medium text-[#101827] dark:text-white">{tx.title}</td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{tx.category}</td>
                        <td className="px-4 py-3 text-xs capitalize text-slate-500 dark:text-slate-400">
                          {tx.type === 'poupanca' ? 'Poupança' : tx.type}
                        </td>
                        <td
                          className={`px-6 py-3 text-right font-mono tabular-nums font-medium ${
                            tx.type === 'receita'
                              ? 'text-[#16A34A]'
                              : tx.type === 'poupanca'
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-[#101827] dark:text-white'
                          }`}
                        >
                          {tx.type === 'receita' ? '+' : '-'}
                          {formatCurrency(tx.amount, user.currency)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onRequestDelete('Eliminar movimento', `Remover "${tx.title}" do histórico?`, () =>
                                onSaveFinances(finances.filter((x) => x.id !== tx.id))
                              )
                            }
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            aria-label="Eliminar movimento"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* DIARIO TAB */}
      {tab === 'diario' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveJournal}
            className="lg:col-span-8 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-700/70">
              <div>
                <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">Diário pessoal</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{formatLongDatePt(journalDate)}</p>
              </div>
              <input
                type="date"
                value={journalDate}
                onChange={(e) => selectJournalDate(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-1.5 text-xs font-mono text-[#101827] dark:text-white"
              />
            </div>

            {[
              { label: 'O que fiz hoje', value: didToday, setter: setDidToday, placeholder: 'Regista as principais ações e compromissos realizados.' },
              { label: 'O que aprendi', value: learned, setter: setLearned, placeholder: 'Ideias, leituras, conversas ou lições práticas.' },
              { label: 'O que correu bem', value: wentWell, setter: setWentWell, placeholder: 'Vitórias, momentos de foco e gratidão.' },
              { label: 'O que preciso melhorar', value: toImprove, setter: setToImprove, placeholder: 'Ajustes concretos para evoluir amanhã.' },
              { label: 'Objetivos para amanhã', value: tomorrowGoals, setter: setTomorrowGoals, placeholder: 'Define até 3 prioridades claras para o próximo dia.' },
            ].map((field) => (
              <div key={field.label}>
                <label className="block text-xs font-semibold text-[#101827] dark:text-slate-200 mb-1.5">
                  {field.label}
                </label>
                <textarea
                  rows={3}
                  value={field.value}
                  onChange={(e) => field.setter(e.target.value)}
                  placeholder={field.placeholder}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2.5 text-sm text-[#101827] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
                />
              </div>
            ))}

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-[#16A34A] font-medium">
                {journalSavedToast ? 'Entrada guardada na tua conta.' : ''}
              </span>
              <button type="submit" className="rounded-lg bg-[#101827] dark:bg-[#16A34A] px-5 py-2.5 text-sm font-medium text-white cursor-pointer">
                Guardar entrada
              </button>
            </div>
          </form>

          <aside className="lg:col-span-4 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
            <h3 className="font-display text-sm font-semibold text-[#101827] dark:text-white mb-4">
              Entradas anteriores
            </h3>
            {journal.length === 0 ? (
              <div className="py-8 text-center">
                <BookText className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500 dark:text-slate-400">As tuas reflexões guardadas aparecerão aqui.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {journal.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => selectJournalDate(entry.date)}
                    className={`w-full text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                      entry.date === journalDate
                        ? 'border-[#16A34A] bg-[#16A34A]/[0.06]'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <p className="text-xs font-mono font-semibold text-[#101827] dark:text-white">{entry.date}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {entry.didToday || entry.learned || entry.wentWell || 'Entrada sem resumo'}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Goal Create Modal */}
      {goalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setGoalModal(false)}>
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold text-[#101827] dark:text-white">Nova meta</h3>
              <button type="button" onClick={() => setGoalModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGoal} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Objetivo</label>
                <input required type="text" value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="Ex.: Correr 40 km este mês" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Horizonte</label>
                  <select value={gHorizon} onChange={(e) => setGHorizon(e.target.value as GoalHorizon)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white">
                    <option value="diaria">Diária</option>
                    <option value="semanal">Semanal</option>
                    <option value="mensal">Mensal</option>
                    <option value="anual">Anual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Área</label>
                  <select value={gArea} onChange={(e) => setGArea(e.target.value as LifeArea)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white">
                    {(Object.keys(AREA_CONFIG) as LifeArea[]).map((k) => (
                      <option key={k} value={k}>
                        {AREA_CONFIG[k].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Prioridade</label>
                  <select value={gPriority} onChange={(e) => setGPriority(e.target.value as Priority)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white">
                    <option value="alta">Alta</option>
                    <option value="media">Média</option>
                    <option value="baixa">Baixa</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Meta numérica</label>
                  <input type="number" min={1} value={gTarget} onChange={(e) => setGTarget(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Atual</label>
                  <input type="number" min={0} value={gCurrent} onChange={(e) => setGCurrent(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Unidade</label>
                  <input type="text" value={gUnit} onChange={(e) => setGUnit(e.target.value)} placeholder="km, págs, h" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Prazo</label>
                <input type="date" value={gDeadline} onChange={(e) => setGDeadline(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Descrição (opcional)</label>
                <textarea rows={2} value={gDesc} onChange={(e) => setGDesc(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setGoalModal(false)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-[#16A34A] px-5 py-2 text-sm font-medium text-white cursor-pointer">
                  Criar meta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
