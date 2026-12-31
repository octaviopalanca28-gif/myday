import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Activity as ActivityIcon,
  BookOpen,
  Megaphone,
  Search,
  RefreshCw,
  Ban,
  CheckCircle2,
  Trash2,
  Crown,
  Download,
  Loader2,
  Lock,
  Wrench,
  History,
} from 'lucide-react';
import type { AdminOverviewResponse, AdminUserSummary, AppConfig, UserProfile } from '../types';
import { api } from '../utils/api';
import { formatShortDatePt } from '../utils/date';

interface AdminViewProps {
  token: string;
  currentUser: UserProfile;
  onConfigUpdated: (cfg: AppConfig) => void;
  onRequestDelete: (title: string, message: string, onConfirm: () => void) => void;
  onToast: (msg: string) => void;
}

const AUDIT_LABELS: Record<string, string> = {
  owner_verified: 'Proprietário verificado',
  user_registered: 'Novo registo',
  user_login: 'Início de sessão',
  user_suspended: 'Conta suspensa',
  user_reactivated: 'Conta reativada',
  user_role_changed: 'Permissão alterada',
  user_deleted: 'Conta eliminada',
  user_self_deleted: 'Eliminação própria',
  config_updated: 'Definições globais',
};

export const AdminView: React.FC<AdminViewProps> = ({
  token,
  currentUser,
  onConfigUpdated,
  onRequestDelete,
  onToast,
}) => {
  const [tab, setTab] = useState<'overview' | 'users' | 'controls' | 'logs'>('overview');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Editable global config state
  const [announcementEnabled, setAnnouncementEnabled] = useState(false);
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementMessage, setAnnouncementMessage] = useState('');
  const [announcementType, setAnnouncementType] = useState<AppConfig['announcementType']>('info');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [allowNewRegistrations, setAllowNewRegistrations] = useState(true);
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getAdminOverview(token);
      setOverview(res);
      setAnnouncementEnabled(res.appConfig.announcementEnabled);
      setAnnouncementTitle(res.appConfig.announcementTitle);
      setAnnouncementMessage(res.appConfig.announcementMessage);
      setAnnouncementType(res.appConfig.announcementType);
      setMaintenanceMode(res.appConfig.maintenanceMode);
      setMaintenanceMessage(res.appConfig.maintenanceMessage);
      setAllowNewRegistrations(res.appConfig.allowNewRegistrations);
      setWelcomeMessage(res.appConfig.welcomeMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar os dados administrativos.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleSaveConfig = async (patch?: Partial<AppConfig>) => {
    setSavingConfig(true);
    setError('');
    try {
      const payload: Partial<AppConfig> = patch || {
        announcementEnabled,
        announcementTitle: announcementTitle.trim(),
        announcementMessage: announcementMessage.trim(),
        announcementType,
        maintenanceMode,
        maintenanceMessage: maintenanceMessage.trim(),
        allowNewRegistrations,
        welcomeMessage: welcomeMessage.trim(),
      };
      const res = await api.updateAppConfig(token, payload);
      onConfigUpdated(res.appConfig);
      onToast('Controlos globais atualizados.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar definições globais.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleSuspend = (target: AdminUserSummary) => {
    const nextSuspended = !target.suspended;
    onRequestDelete(
      nextSuspended ? 'Suspender conta' : 'Reativar conta',
      nextSuspended
        ? `Queres suspender temporariamente o acesso de ${target.email}? Os dados serão preservados.`
        : `Queres reativar o acesso de ${target.email} ao MYDAY?`,
      async () => {
        setBusyId(target.id);
        try {
          await api.updateUserStatus(token, target.id, nextSuspended);
          onToast(nextSuspended ? 'Conta suspensa.' : 'Conta reativada.');
          await loadOverview();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Erro ao atualizar estado da conta.');
        } finally {
          setBusyId(null);
        }
      }
    );
  };

  const handleToggleRole = async (target: AdminUserSummary) => {
    const nextRole = target.role === 'admin' ? 'user' : 'admin';
    setBusyId(target.id);
    setError('');
    try {
      await api.updateUserRole(token, target.id, nextRole);
      onToast(`Papel de ${target.name} alterado para ${nextRole === 'admin' ? 'Administrador' : 'Utilizador'}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar permissão.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = (target: AdminUserSummary) => {
    onRequestDelete(
      'Eliminar conta permanentemente',
      `Queres remover "${target.name}" (${target.email}) e todos os respetivos dados? Esta ação não pode ser desfeita.`,
      async () => {
        setBusyId(target.id);
        try {
          await api.deleteUserAdmin(token, target.id);
          onToast('Conta eliminada pelo administrador.');
          await loadOverview();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Erro ao eliminar utilizador.');
        } finally {
          setBusyId(null);
        }
      }
    );
  };

  const handleExportReport = () => {
    if (!overview) return;
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), exportedBy: currentUser.email, ...overview }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `myday-admin-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredUsers = (overview?.users || []).filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const completionRate =
    overview && overview.totals.activities > 0
      ? Math.round((overview.totals.completedActivities / overview.totals.activities) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] mb-1">
            <Crown className="w-3.5 h-3.5" />
            <span>{currentUser.isOwner ? 'Proprietário do MYDAY' : 'Administrador'}</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#101827] dark:text-white tracking-tight">
            Painel de administração
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Controlo total sobre contas registadas, comunicados globais, novos registos e manutenção da aplicação.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-2 text-xs font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            disabled={!overview}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#101827] dark:bg-[#16A34A] px-3.5 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar relatório</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 self-start w-fit">
        {[
          { id: 'overview' as const, label: 'Visão geral' },
          { id: 'users' as const, label: `Utilizadores (${overview?.totals.users ?? 0})` },
          { id: 'controls' as const, label: 'Controlos & Avisos' },
          { id: 'logs' as const, label: 'Registo de atividade' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === item.id
                ? 'bg-[#101827] dark:bg-[#16A34A] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#101827] dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading && !overview ? (
        <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-14 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#16A34A] mx-auto" />
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">A carregar dados de administração...</p>
        </div>
      ) : overview && (
        <>
          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs">Contas registadas</span>
                    <Users className="w-4 h-4 text-[#16A34A]" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#101827] dark:text-white">
                    {overview.totals.users}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {overview.totals.activeUsers} ativas · {overview.totals.suspendedUsers} suspensas
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs">Atividades totais</span>
                    <ActivityIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#101827] dark:text-white">
                    {overview.totals.activities}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {completionRate}% concluídas ({overview.totals.completedActivities})
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs">Livros & Vídeos</span>
                    <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#101827] dark:text-white">
                    {overview.totals.books + overview.totals.videos}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {overview.totals.books} livros · {overview.totals.videos} vídeos
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs">Metas, Hábitos & Diário</span>
                    <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#101827] dark:text-white">
                    {overview.totals.goals + overview.totals.habits + overview.totals.journal}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {overview.totals.goals} metas · {overview.totals.habits} hábitos · {overview.totals.journal} notas
                  </p>
                </div>
              </div>

              {/* Quick operational switches */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-[#16A34A] mt-0.5 shrink-0" />
                    <div>
                      <h2 className="text-sm font-semibold text-[#101827] dark:text-white">Novos registos públicos</h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {overview.appConfig.allowNewRegistrations
                          ? 'Qualquer pessoa pode criar uma nova conta agora.'
                          : 'Registos pausados: apenas contas existentes entram.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={savingConfig}
                    onClick={() => handleSaveConfig({ allowNewRegistrations: !overview.appConfig.allowNewRegistrations })}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                      overview.appConfig.allowNewRegistrations
                        ? 'bg-[#16A34A] text-white hover:bg-[#15803D]'
                        : 'bg-slate-200 dark:bg-slate-700 text-[#101827] dark:text-white'
                    }`}
                  >
                    {overview.appConfig.allowNewRegistrations ? 'Aberto' : 'Bloqueado'}
                  </button>
                </section>

                <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Wrench className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <div>
                      <h2 className="text-sm font-semibold text-[#101827] dark:text-white">Modo de manutenção</h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {overview.appConfig.maintenanceMode
                          ? 'Ativo: utilizadores comuns veem aviso de manutenção.'
                          : 'Desativado: aplicação aberta normalmente a todos.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={savingConfig}
                    onClick={() => handleSaveConfig({ maintenanceMode: !overview.appConfig.maintenanceMode })}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                      overview.appConfig.maintenanceMode
                        ? 'bg-amber-600 text-white hover:bg-amber-700'
                        : 'bg-slate-200 dark:bg-slate-700 text-[#101827] dark:text-white'
                    }`}
                  >
                    {overview.appConfig.maintenanceMode ? 'Em manutenção' : 'Normal'}
                  </button>
                </section>
              </div>
            </div>
          )}

          {/* USERS TAB */}
          {tab === 'users' && (
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Procurar conta por nome ou e-mail..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] pl-9 pr-3 py-2 text-sm text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
                />
              </div>

              <div className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 divide-y divide-slate-100 dark:divide-slate-700/70">
                {filteredUsers.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    Nenhuma conta encontrada.
                  </p>
                ) : (
                  filteredUsers.map((u) => (
                    <div
                      key={u.id}
                      className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#101827] dark:text-white truncate">{u.name}</p>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                              u.isOwner
                                ? 'bg-[#16A34A]/15 text-[#15803D] dark:text-emerald-400'
                                : u.role === 'admin'
                                ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {u.isOwner ? 'Proprietário' : u.role === 'admin' ? 'Admin' : 'Utilizador'}
                          </span>
                          {u.suspended && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-red-500/15 text-red-600 dark:text-red-400">
                              Suspenso
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{u.email}</p>
                        <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                          {u.stats.activities} atividades · {u.stats.books} livros · {u.stats.videos} vídeos · {u.stats.goals} metas · Desde {formatShortDatePt(u.createdAt.slice(0, 10))}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {u.isOwner ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A]">
                            <ShieldCheck className="w-4 h-4" />
                            <span>Conta principal protegida</span>
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => handleToggleRole(u)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                            >
                              <Crown className="w-3.5 h-3.5" />
                              <span>{u.role === 'admin' ? 'Remover Admin' : 'Tornar Admin'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => handleToggleSuspend(u)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer disabled:opacity-50"
                            >
                              {u.suspended ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                              <span>{u.suspended ? 'Reativar' : 'Suspender'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => handleDeleteUser(u)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/60 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Eliminar</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* CONTROLS & ANNOUNCEMENTS TAB */}
          {tab === 'controls' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveConfig();
              }}
              className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6 space-y-6 max-w-3xl"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <Megaphone className="w-4 h-4 text-[#16A34A]" />
                    <div>
                      <h2 className="text-sm font-semibold text-[#101827] dark:text-white">Comunicado global</h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Publica um aviso visível no topo da aplicação para todos os utilizadores.
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={announcementEnabled}
                      onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:bg-[#16A34A] transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-4" />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Título do comunicado
                    </label>
                    <input
                      type="text"
                      value={announcementTitle}
                      onChange={(e) => setAnnouncementTitle(e.target.value)}
                      placeholder="Ex.: Nova atualização disponível"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm text-[#101827] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Tipo</label>
                    <select
                      value={announcementType}
                      onChange={(e) => setAnnouncementType(e.target.value as AppConfig['announcementType'])}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white"
                    >
                      <option value="info">Informativo</option>
                      <option value="destaque">Destaque</option>
                      <option value="alerta">Alerta</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Mensagem para os utilizadores
                  </label>
                  <textarea
                    rows={3}
                    value={announcementMessage}
                    onChange={(e) => setAnnouncementMessage(e.target.value)}
                    placeholder="Escreve a mensagem que queres comunicar dentro do MYDAY..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm text-[#101827] dark:text-white"
                  />
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100 dark:border-slate-700/70 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Mensagem de boas-vindas (ecrã de entrada)
                  </label>
                  <input
                    type="text"
                    value={welcomeMessage}
                    onChange={(e) => setWelcomeMessage(e.target.value)}
                    placeholder="Ex.: Bem-vindo ao MYDAY — organiza cada dia com foco."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm text-[#101827] dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowNewRegistrations}
                      onChange={(e) => setAllowNewRegistrations(e.target.checked)}
                      className="w-4 h-4 accent-[#16A34A]"
                    />
                    <span>Permitir criação de novas contas</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={maintenanceMode}
                      onChange={(e) => setMaintenanceMode(e.target.checked)}
                      className="w-4 h-4 accent-amber-600"
                    />
                    <span>Ativar modo de manutenção</span>
                  </label>
                </div>

                {maintenanceMode && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Mensagem exibida durante a manutenção
                    </label>
                    <input
                      type="text"
                      value={maintenanceMessage}
                      onChange={(e) => setMaintenanceMessage(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm text-[#101827] dark:text-white"
                    />
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-700/70 flex justify-end">
                <button
                  type="submit"
                  disabled={savingConfig}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
                >
                  {savingConfig && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Guardar controlos globais</span>
                </button>
              </div>
            </form>
          )}

          {/* AUDIT LOGS TAB */}
          {tab === 'logs' && (
            <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#16A34A]" />
                <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">
                  Histórico recente da aplicação
                </h2>
              </div>
              {overview.auditLogs.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                  Ainda não existem eventos registados.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-700/70">
                  {overview.auditLogs.map((log) => (
                    <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#101827] dark:text-white">
                          {AUDIT_LABELS[log.action] || log.action}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {log.details} · <span className="font-mono">{log.actorEmail}</span>
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                        {new Date(log.createdAt).toLocaleString('pt-PT')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
};
