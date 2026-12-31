import React, { useEffect, useRef, useState } from 'react';
import { Bell, Download, Upload, LogOut, Trash2, Sun, Moon, Volume2, Check, Music, Play, Square } from 'lucide-react';
import type { ThemeMode, UserDataBundle, UserProfile, VisualProfile } from '../types';
import { CURRENCIES, VISUAL_PROFILE_OPTIONS, getProfileImages } from '../constants';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendBrowserNotification,
} from '../hooks/useAlarmEngine';
import { ALARM_TONES, startAlarmPlayback, stopCurrentAlarmPlayback } from '../utils/alarmAudio';
import {
  deleteCustomRingtone,
  formatAudioSize,
  saveCustomRingtone,
  type CustomRingtoneMeta,
} from '../utils/audioStore';
import { PWAInstallButton } from './PWAComponents';
import { SafeImage } from './SafeImage';

interface SettingsViewProps {
  user: UserProfile;
  theme: ThemeMode;
  data: UserDataBundle;
  customRingtones: CustomRingtoneMeta[];
  onRingtoneAdded: (tone: CustomRingtoneMeta) => void;
  onRingtoneDeleted: (id: string) => void;
  onToggleTheme: () => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onImportBackup: (data: Partial<UserDataBundle>) => Promise<void>;
  onLogout: () => void;
  onDeleteAccount: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  theme,
  data,
  customRingtones,
  onRingtoneAdded,
  onRingtoneDeleted,
  onToggleTheme,
  onUpdateProfile,
  onImportBackup,
  onLogout,
  onDeleteAccount,
}) => {
  const [name, setName] = useState(user.name);
  const [roleTitle, setRoleTitle] = useState(user.roleTitle || '');
  const [wakeTime, setWakeTime] = useState(user.wakeTime);
  const [sleepTime, setSleepTime] = useState(user.sleepTime);
  const [dailyReadingGoal, setDailyReadingGoal] = useState(user.dailyReadingGoal);
  const [currency, setCurrency] = useState(user.currency);
  const [monthlyBudget, setMonthlyBudget] = useState(user.monthlyBudget);
  const [defaultLeadMinutes, setDefaultLeadMinutes] = useState(user.defaultLeadMinutes);
  const [alarmSoundEnabled, setAlarmSoundEnabled] = useState(user.alarmSoundEnabled);
  const [saving, setSaving] = useState(false);
  const [visualSaving, setVisualSaving] = useState(false);
  const [visualFeedback, setVisualFeedback] = useState('');
  const [playingToneId, setPlayingToneId] = useState<string | null>(null);
  const [audioFeedback, setAudioFeedback] = useState('');
  const [feedback, setFeedback] = useState('');
  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermission());
  const fileRef = useRef<HTMLInputElement>(null);
  const audioUploadRef = useRef<HTMLInputElement>(null);

  const defaultTone = user.defaultAlarmTone || 'amanhecer';

  useEffect(() => {
    return () => {
      stopCurrentAlarmPlayback();
    };
  }, []);

  const handleToggleTonePreview = (toneId: string) => {
    if (playingToneId === toneId) {
      stopCurrentAlarmPlayback();
      setPlayingToneId(null);
      return;
    }
    setPlayingToneId(toneId);
    startAlarmPlayback(toneId, {
      loop: false,
      volume: 0.78,
      onEnded: () => setPlayingToneId(null),
    });
  };

  const handleSetDefaultTone = async (toneId: string) => {
    try {
      await onUpdateProfile({ defaultAlarmTone: toneId });
      setAudioFeedback('Música padrão de alarme atualizada.');
      setTimeout(() => setAudioFeedback(''), 3000);
    } catch (err) {
      setAudioFeedback(err instanceof Error ? err.message : 'Erro ao guardar toque.');
    }
  };

  const handleUploadRingtone = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioFeedback('');
    try {
      const saved = await saveCustomRingtone(file);
      onRingtoneAdded(saved);
      await onUpdateProfile({ defaultAlarmTone: saved.id });
      setAudioFeedback(`"${saved.name}" carregada e definida como toque padrão.`);
      setPlayingToneId(saved.id);
      startAlarmPlayback(saved.id, {
        loop: false,
        volume: 0.75,
        onEnded: () => setPlayingToneId(null),
      });
    } catch (err) {
      setAudioFeedback(err instanceof Error ? err.message : 'Erro ao carregar ficheiro de música.');
    } finally {
      if (audioUploadRef.current) audioUploadRef.current.value = '';
    }
  };

  const handleDeleteRingtone = async (id: string) => {
    if (playingToneId === id) {
      stopCurrentAlarmPlayback();
      setPlayingToneId(null);
    }
    await deleteCustomRingtone(id);
    onRingtoneDeleted(id);
    if (defaultTone === id) {
      await onUpdateProfile({ defaultAlarmTone: 'amanhecer' });
    }
    setAudioFeedback('Música removida.');
  };

  const currentVisualProfile: VisualProfile = user.visualProfile || 'balanced';
  const previewImages = getProfileImages(currentVisualProfile);

  const handleSelectVisualProfile = async (next: VisualProfile) => {
    if (next === currentVisualProfile) return;
    setVisualSaving(true);
    setVisualFeedback('');
    try {
      await onUpdateProfile({ visualProfile: next });
      const label = VISUAL_PROFILE_OPTIONS.find((o) => o.id === next)?.label || next;
      setVisualFeedback(`Fotografias atualizadas para o perfil ${label}.`);
      setTimeout(() => setVisualFeedback(''), 3000);
    } catch (err) {
      setVisualFeedback(err instanceof Error ? err.message : 'Erro ao atualizar perfil visual.');
    } finally {
      setVisualSaving(false);
    }
  };

  useEffect(() => {
    setName(user.name);
    setRoleTitle(user.roleTitle || '');
    setWakeTime(user.wakeTime);
    setSleepTime(user.sleepTime);
    setDailyReadingGoal(user.dailyReadingGoal);
    setCurrency(user.currency);
    setMonthlyBudget(user.monthlyBudget);
    setDefaultLeadMinutes(user.defaultLeadMinutes);
    setAlarmSoundEnabled(user.alarmSoundEnabled);
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      await onUpdateProfile({
        name: name.trim(),
        roleTitle: roleTitle.trim(),
        wakeTime,
        sleepTime,
        dailyReadingGoal: Math.max(1, Number(dailyReadingGoal) || 20),
        currency,
        monthlyBudget: Math.max(0, Number(monthlyBudget) || 0),
        defaultLeadMinutes: Math.max(0, Number(defaultLeadMinutes) || 0),
        alarmSoundEnabled,
      });
      setFeedback('Definições guardadas com sucesso.');
      setTimeout(() => setFeedback(''), 3000);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao guardar definições.');
    } finally {
      setSaving(false);
    }
  };

  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      await onUpdateProfile({ notificationsEnabled: true });
      await sendBrowserNotification('MYDAY — Notificações ativas', 'Vais receber alertas reais antes das tuas atividades.', 'myday-welcome');
      setFeedback('Notificações do navegador ativadas.');
    }
  };

  const handleTestAlarm = async () => {
    if (alarmSoundEnabled) {
      setPlayingToneId(defaultTone);
      startAlarmPlayback(defaultTone, {
        loop: false,
        volume: 0.8,
        onEnded: () => setPlayingToneId(null),
      });
    }
    if (notifPerm === 'granted') {
      await sendBrowserNotification('MYDAY — Teste de alarme', 'Este é um teste real de notificação e música.', `myday-test-${Date.now()}`);
      setFeedback('Notificação de teste enviada.');
    } else {
      setFeedback('Música reproduzida. Ativa as notificações do navegador para alertas do sistema.');
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), user: { name: user.name, email: user.email }, data }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `myday-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { data?: Partial<UserDataBundle> };
      const payload = parsed.data || (parsed as Partial<UserDataBundle>);
      await onImportBackup(payload);
      setFeedback('Cópia de segurança restaurada com sucesso.');
    } catch {
      setFeedback('Ficheiro de cópia de segurança inválido.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const permLabel =
    notifPerm === 'granted'
      ? 'Ativadas no navegador'
      : notifPerm === 'denied'
      ? 'Bloqueadas nas definições do navegador'
      : notifPerm === 'unsupported'
      ? 'Não suportadas neste navegador'
      : 'Por ativar';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#101827] dark:text-white tracking-tight">
          Definições e perfil
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Gere a tua conta, aparência, notificações reais, cópias de segurança e instalação PWA.
        </p>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSaveProfile} className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6 space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">Perfil pessoal</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{user.email}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Nome</label>
            <input required type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm text-[#101827] dark:text-white" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Foco / Profissão</label>
            <input type="text" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm text-[#101827] dark:text-white" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Hora de acordar</label>
            <input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm font-mono text-[#101827] dark:text-white" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Hora de dormir</label>
            <input type="time" value={sleepTime} onChange={(e) => setSleepTime(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm font-mono text-[#101827] dark:text-white" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Meta diária de leitura (páginas)</label>
            <input type="number" min={1} value={dailyReadingGoal} onChange={(e) => setDailyReadingGoal(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm font-mono text-[#101827] dark:text-white" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Moeda</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm text-[#101827] dark:text-white">
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Orçamento mensal</label>
            <input type="number" min={0} value={monthlyBudget} onChange={(e) => setMonthlyBudget(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm font-mono text-[#101827] dark:text-white" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Antecedência padrão de alarmes (min)</label>
            <input type="number" min={0} max={180} value={defaultLeadMinutes} onChange={(e) => setDefaultLeadMinutes(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm font-mono text-[#101827] dark:text-white" />
          </div>
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={alarmSoundEnabled}
            onChange={(e) => setAlarmSoundEnabled(e.target.checked)}
            className="w-4 h-4 accent-[#16A34A]"
          />
          <span>Ativar som harmónico nos alarmes quando suportado</span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/70">
          <span className="text-xs font-medium text-[#16A34A]">{feedback}</span>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#101827] dark:bg-[#16A34A] hover:opacity-90 px-5 py-2 text-sm font-medium text-white cursor-pointer"
          >
            {saving ? 'A guardar...' : 'Guardar alterações'}
          </button>
        </div>
      </form>

      {/* Visual Profile Personalization */}
      <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">
              Personalização visual das fotografias
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Escolhe o estilo de imagens exibidas em toda a aplicação (treino, leitura, meditação, corrida e trabalho).
            </p>
          </div>
          {visualFeedback && (
            <span className="text-xs font-medium text-[#16A34A]">{visualFeedback}</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {VISUAL_PROFILE_OPTIONS.map((opt) => {
            const active = currentVisualProfile === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={visualSaving}
                onClick={() => handleSelectVisualProfile(opt.id)}
                className={`relative rounded-xl border p-4 text-left transition-colors cursor-pointer disabled:opacity-60 ${
                  active
                    ? 'border-[#16A34A] bg-[#16A34A]/[0.06] dark:bg-[#16A34A]/[0.12]'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#101827] dark:text-white">{opt.label}</span>
                  <span
                    className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 ${
                      active ? 'bg-[#16A34A] border-[#16A34A] text-white' : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{opt.description}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Físico', src: previewImages.fisico },
            { label: 'Mental', src: previewImages.mental },
            { label: 'Espiritual', src: previewImages.espiritual },
            { label: 'Profissional', src: previewImages.profissional },
          ].map((item) => (
            <div key={item.label} className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-900">
              <SafeImage
                src={item.src}
                alt={`Pré-visualização ${item.label}`}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101827]/80 via-transparent to-transparent" />
              <span className="absolute bottom-2 left-2.5 text-[11px] font-medium text-white">{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Alarm Music & Custom Ringtones */}
      <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white flex items-center gap-2">
              <Music className="w-4 h-4 text-[#16A34A]" />
              <span>Músicas e toques de alarme</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ouve e escolhe uma melodia integrada ou carrega músicas diretamente da galeria do teu dispositivo (MP3, M4A, WAV).
            </p>
          </div>
          <button
            type="button"
            onClick={() => audioUploadRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Carregar música</span>
          </button>
          <input
            ref={audioUploadRef}
            type="file"
            accept="audio/*"
            onChange={handleUploadRingtone}
            className="hidden"
          />
        </div>

        {audioFeedback && <p className="text-xs font-medium text-[#16A34A]">{audioFeedback}</p>}

        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Melodias integradas</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ALARM_TONES.map((tone) => {
              const selected = defaultTone === tone.id;
              const playing = playingToneId === tone.id;
              return (
                <div
                  key={tone.id}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-3 transition-colors ${
                    selected
                      ? 'border-[#16A34A] bg-[#16A34A]/[0.06] dark:bg-[#16A34A]/[0.12]'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSetDefaultTone(tone.id)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-[#101827] dark:text-white flex items-center gap-1.5">
                      <span className="truncate">{tone.label}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{tone.description}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleTonePreview(tone.id)}
                    className="shrink-0 p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label={playing ? `Parar ${tone.label}` : `Ouvir ${tone.label}`}
                  >
                    {playing ? <Square className="w-3.5 h-3.5 text-red-500" /> : <Play className="w-3.5 h-3.5 text-[#16A34A]" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {customRingtones.length > 0 && (
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-700/70">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">As tuas músicas carregadas</p>
            <div className="space-y-2">
              {customRingtones.map((ct) => {
                const selected = defaultTone === ct.id;
                const playing = playingToneId === ct.id;
                return (
                  <div
                    key={ct.id}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 ${
                      selected
                        ? 'border-[#16A34A] bg-[#16A34A]/[0.06] dark:bg-[#16A34A]/[0.12]'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSetDefaultTone(ct.id)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-sm font-medium text-[#101827] dark:text-white flex items-center gap-1.5">
                        <span className="truncate">{ct.name}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400">{formatAudioSize(ct.size)}</p>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleTonePreview(ct.id)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label={playing ? 'Parar música' : 'Ouvir música'}
                      >
                        {playing ? <Square className="w-3.5 h-3.5 text-red-500" /> : <Play className="w-3.5 h-3.5 text-[#16A34A]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRingtone(ct.id)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label="Eliminar música"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Theme & Notifications */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">Aparência</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Alterna entre o modo claro e o modo escuro azul-marinho.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}</span>
          </button>
        </section>

        <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#16A34A]" />
              <span>Notificações reais</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Estado atual: {permLabel}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-3.5 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Ativar notificações
              </button>
            )}
            <button
              type="button"
              onClick={handleTestAlarm}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Testar alarme e som</span>
            </button>
          </div>
        </section>
      </div>

      {/* PWA Install & Backup */}
      <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6 space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">Aplicação e dados</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Instala o MYDAY como aplicação nativa ou exporta uma cópia de segurança dos teus dados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton variant="full" />
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exportar JSON</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Importar cópia</span>
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
        </div>
      </section>

      {/* Account Actions */}
      <section className="rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 p-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-[#101827] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Terminar sessão</span>
        </button>
        <button
          type="button"
          onClick={onDeleteAccount}
          className="inline-flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/60 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Eliminar conta e dados</span>
        </button>
      </section>
    </div>
  );
};
