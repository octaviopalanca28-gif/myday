import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Dumbbell,
  Loader2,
  Music,
  Play,
  Square,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import type {
  Activity,
  ActivityAttachment,
  Book,
  LifeArea,
  Priority,
  RepeatRule,
  VideoItem,
} from '../types';
import { AREA_CONFIG, REPEAT_LABEL } from '../constants';
import { addDays, formatShortDatePt, genId, minutesToTime, timeToMinutes, toDateStr } from '../utils/date';
import { requestNotificationPermission } from '../hooks/useAlarmEngine';
import { ALARM_TONES, startAlarmPlayback, stopCurrentAlarmPlayback } from '../utils/alarmAudio';
import { saveCustomRingtone, type CustomRingtoneMeta } from '../utils/audioStore';
import { QUICK_WORKOUTS } from '../workouts';
import { api } from '../utils/api';

interface ActivityModalProps {
  open: boolean;
  token: string;
  initial?: Partial<Activity> | null;
  defaultDate?: string;
  defaultLeadMinutes?: number;
  defaultAlarmSound?: boolean;
  defaultAlarmTone?: string;
  books: Book[];
  videos: VideoItem[];
  customRingtones: CustomRingtoneMeta[];
  onRingtoneAdded: (tone: CustomRingtoneMeta) => void;
  onTestAlarm: (draft: Activity) => void;
  onSave: (activity: Activity) => Promise<void> | void;
  onClose: () => void;
}

export const ActivityModal: React.FC<ActivityModalProps> = ({
  open,
  token,
  initial,
  defaultDate,
  defaultLeadMinutes = 10,
  defaultAlarmSound = true,
  defaultAlarmTone = 'amanhecer',
  books,
  videos,
  customRingtones,
  onRingtoneAdded,
  onTestAlarm,
  onSave,
  onClose,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(defaultDate || toDateStr());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [priority, setPriority] = useState<Priority>('media');
  const [category, setCategory] = useState<LifeArea>('profissional');
  const [repeat, setRepeat] = useState<RepeatRule>('nenhuma');

  // Alarm settings
  const [alarmEnabled, setAlarmEnabled] = useState(true);
  const [alarmTime, setAlarmTime] = useState('09:00');
  const [leadMinutes, setLeadMinutes] = useState(defaultLeadMinutes);
  const [alarmRepeat, setAlarmRepeat] = useState<'uma_vez' | 'a_cada_5m' | 'diario'>('uma_vez');
  const [alarmSound, setAlarmSound] = useState(defaultAlarmSound);
  const [alarmTone, setAlarmTone] = useState(defaultAlarmTone);
  const [alarmMessage, setAlarmMessage] = useState('');
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const audioInputRef = useRef<HTMLInputElement>(null);

  // Linked resource attachment
  const [attachType, setAttachType] = useState<'none' | 'book' | 'video' | 'workout'>('none');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [customBookTitle, setCustomBookTitle] = useState('');
  const [customBookTheme, setCustomBookTheme] = useState('');
  const [selectedVideoId, setSelectedVideoId] = useState('');
  const [customVideoUrl, setCustomVideoUrl] = useState('');
  const [fetchingVideo, setFetchingVideo] = useState(false);
  const [fetchedVideo, setFetchedVideo] = useState<{
    videoId: string;
    url: string;
    title: string;
    channel: string;
    thumbnailUrl: string;
  } | null>(null);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState(QUICK_WORKOUTS[0].id);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const todayStr = toDateStr();
  const tomorrowStr = addDays(todayStr, 1);
  const afterTomorrowStr = addDays(todayStr, 2);

  useEffect(() => {
    if (!open) {
      stopCurrentAlarmPlayback();
      setPreviewPlaying(false);
      return;
    }
    setError('');
    setSaving(false);
    setPreviewPlaying(false);
    setTitle(initial?.title || '');
    setDescription(initial?.description || '');
    setNotes(initial?.notes || '');
    setDate(initial?.date || defaultDate || toDateStr());
    setStartTime(initial?.startTime || '09:00');
    setEndTime(initial?.endTime || '10:00');
    setPriority(initial?.priority || 'media');
    setCategory(initial?.category || 'profissional');
    setRepeat(initial?.repeat || 'nenhuma');
    setAlarmEnabled(initial?.alarmEnabled ?? true);
    setAlarmTime(initial?.alarmTime || initial?.startTime || '09:00');
    setLeadMinutes(initial?.leadMinutes ?? defaultLeadMinutes);
    setAlarmRepeat(initial?.alarmRepeat || 'uma_vez');
    setAlarmSound(initial?.alarmSound ?? defaultAlarmSound);
    setAlarmTone(initial?.alarmTone || defaultAlarmTone || 'amanhecer');
    setAlarmMessage(initial?.alarmMessage || '');

    const att = initial?.attachment;
    if (att?.type === 'book') {
      setAttachType('book');
      setSelectedBookId(att.bookId || '');
      setCustomBookTitle(att.bookId ? '' : att.bookTitle || '');
      setCustomBookTheme(att.bookTheme || '');
      setSelectedVideoId('');
      setCustomVideoUrl('');
      setFetchedVideo(null);
    } else if (att?.type === 'video') {
      setAttachType('video');
      setSelectedVideoId(att.videoId || '');
      setCustomVideoUrl(att.videoId ? '' : att.videoUrl || '');
      setFetchedVideo(
        att.videoUrl
          ? {
              videoId: att.videoId || '',
              url: att.videoUrl,
              title: att.videoTitle || '',
              channel: att.videoChannel || '',
              thumbnailUrl: att.videoThumbnailUrl || '',
            }
          : null
      );
      setSelectedBookId('');
      setCustomBookTitle('');
      setCustomBookTheme('');
    } else if (att?.type === 'workout') {
      setAttachType('workout');
      setSelectedWorkoutId(att.workoutId || QUICK_WORKOUTS[0].id);
      setSelectedBookId('');
      setSelectedVideoId('');
      setFetchedVideo(null);
    } else {
      setAttachType('none');
      setSelectedBookId('');
      setCustomBookTitle('');
      setCustomBookTheme('');
      setSelectedVideoId('');
      setCustomVideoUrl('');
      setFetchedVideo(null);
      setSelectedWorkoutId(QUICK_WORKOUTS[0].id);
    }
  }, [open, initial, defaultDate, defaultLeadMinutes, defaultAlarmSound, defaultAlarmTone]);

  if (!open) return null;

  const stopPreview = () => {
    stopCurrentAlarmPlayback();
    setPreviewPlaying(false);
  };

  const handleTogglePreview = () => {
    if (previewPlaying) {
      stopPreview();
      return;
    }
    setPreviewPlaying(true);
    startAlarmPlayback(alarmTone, {
      loop: false,
      volume: 0.78,
      onEnded: () => setPreviewPlaying(false),
    });
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAudio(true);
    setError('');
    try {
      const saved = await saveCustomRingtone(file);
      onRingtoneAdded(saved);
      setAlarmTone(saved.id);
      setAlarmSound(true);
      setPreviewPlaying(true);
      startAlarmPlayback(saved.id, {
        loop: false,
        volume: 0.78,
        onEnded: () => setPreviewPlaying(false),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar o ficheiro de música.');
    } finally {
      setUploadingAudio(false);
      if (audioInputRef.current) audioInputRef.current.value = '';
    }
  };

  const handleFetchVideo = async () => {
    if (!customVideoUrl.trim()) return;
    setFetchingVideo(true);
    setError('');
    try {
      const meta = await api.fetchYouTubeMeta(token, customVideoUrl.trim());
      setFetchedVideo(meta);
      setSelectedVideoId('');
      if (!title.trim()) setTitle(`Assistir: ${meta.title.slice(0, 50)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível importar o vídeo do YouTube.');
    } finally {
      setFetchingVideo(false);
    }
  };

  const buildAttachment = (): ActivityAttachment | undefined => {
    if (attachType === 'book') {
      const saved = books.find((b) => b.id === selectedBookId);
      if (saved) {
        return {
          type: 'book',
          bookId: saved.id,
          bookTitle: saved.title,
          bookAuthor: saved.author,
          bookTheme: customBookTheme.trim() || undefined,
          bookCoverUrl: saved.coverUrl,
          bookCurrentPage: saved.currentPage,
        };
      }
      if (customBookTitle.trim()) {
        return {
          type: 'book',
          bookTitle: customBookTitle.trim(),
          bookTheme: customBookTheme.trim() || undefined,
        };
      }
    }
    if (attachType === 'video') {
      const saved = videos.find((v) => v.id === selectedVideoId);
      if (saved) {
        return {
          type: 'video',
          videoId: saved.videoId,
          videoUrl: saved.url,
          videoTitle: saved.title,
          videoChannel: saved.channel,
          videoThumbnailUrl: saved.thumbnailUrl,
        };
      }
      if (fetchedVideo) {
        return {
          type: 'video',
          videoId: fetchedVideo.videoId,
          videoUrl: fetchedVideo.url,
          videoTitle: fetchedVideo.title,
          videoChannel: fetchedVideo.channel,
          videoThumbnailUrl: fetchedVideo.thumbnailUrl,
        };
      }
      if (customVideoUrl.trim()) {
        return {
          type: 'video',
          videoUrl: customVideoUrl.trim(),
          videoTitle: title.trim() || 'Vídeo do YouTube',
        };
      }
    }
    if (attachType === 'workout') {
      const wk = QUICK_WORKOUTS.find((w) => w.id === selectedWorkoutId);
      if (wk) {
        return {
          type: 'workout',
          workoutId: wk.id,
          workoutTitle: wk.title,
          workoutDurationMin: wk.durationMin,
          workoutSummary: wk.exercises.slice(0, 3).map((e) => e.name).join(' · '),
        };
      }
    }
    return undefined;
  };

  const buildActivityRecord = (): Activity => {
    const now = new Date().toISOString();
    const customTone = customRingtones.find((t) => t.id === alarmTone);
    return {
      id: initial?.id || genId(),
      title: title.trim() || 'Atividade de teste',
      description: description.trim(),
      notes: notes.trim(),
      date,
      startTime,
      endTime,
      priority,
      category,
      repeat,
      completed: initial?.completed ?? false,
      completedAt: initial?.completedAt,
      postponedCount: initial?.postponedCount ?? 0,
      alarmEnabled,
      alarmTime: alarmTime || startTime,
      leadMinutes: Number(leadMinutes) || 0,
      alarmRepeat,
      alarmSound,
      alarmTone,
      alarmCustomToneName: customTone?.name,
      alarmMessage: alarmMessage.trim(),
      attachment: buildAttachment(),
      createdAt: initial?.createdAt || now,
      updatedAt: now,
    };
  };

  const handleStartTimeChange = (nextStart: string) => {
    setStartTime(nextStart);
    if (!initial?.id) {
      setAlarmTime(nextStart);
    }
    if (nextStart && endTime && timeToMinutes(endTime) <= timeToMinutes(nextStart)) {
      setEndTime(minutesToTime(timeToMinutes(nextStart) + 60));
    }
  };

  const handleToggleAlarm = async (checked: boolean) => {
    setAlarmEnabled(checked);
    if (checked && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await requestNotificationPermission();
      } catch {
        // ignore permission prompt error in restricted iframes
      }
    }
  };

  const handleSelectAttachType = (next: 'none' | 'book' | 'video' | 'workout') => {
    setAttachType(next);
    if (next === 'workout') {
      setCategory('fisico');
      if (alarmTone === 'amanhecer') setAlarmTone('treino');
      if (!title.trim()) {
        const wk = QUICK_WORKOUTS.find((w) => w.id === selectedWorkoutId);
        if (wk) setTitle(wk.title);
      }
    } else if (next === 'book') {
      setCategory('mental');
      if (alarmTone === 'treino') setAlarmTone('zen');
    } else if (next === 'video') {
      setCategory('mental');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    stopPreview();
    if (!title.trim()) {
      setError('Indica o título da atividade.');
      return;
    }
    if (!date) {
      setError('Escolhe a data da atividade.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError('A hora de fim deve ser posterior à hora de início.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave(buildActivityRecord());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível guardar a atividade. Tenta novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    stopPreview();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto" onClick={handleClose}>
      <div
        className="w-full max-w-2xl my-auto rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#101827] dark:text-white">
              {initial?.id ? 'Editar atividade' : 'Nova atividade'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {date === todayStr
                ? 'Agendada para hoje'
                : date === tomorrowStr
                ? 'Agendada para amanhã'
                : `Agendada para ${formatShortDatePt(date)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Título da atividade
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Ler 20 páginas, treino rápido ou assistir aula"
              required
              autoFocus
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2.5 text-sm text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50 focus:border-[#16A34A]"
            />
          </div>

          {/* Quick date selector */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Quando queres realizar?
              </label>
              <div className="flex items-center gap-1.5">
                {[
                  { label: 'Hoje', value: todayStr },
                  { label: 'Amanhã', value: tomorrowStr },
                  { label: formatShortDatePt(afterTomorrowStr), value: afterTomorrowStr },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDate(opt.value)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      date === opt.value
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-slate-100 dark:bg-[#101827] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Data</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Início</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => handleStartTimeChange(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Fim</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as LifeArea)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
              >
                {(Object.keys(AREA_CONFIG) as LifeArea[]).map((key) => (
                  <option key={key} value={key}>
                    {AREA_CONFIG[key].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Prioridade</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
              >
                <option value="alta">Alta</option>
                <option value="media">Média</option>
                <option value="baixa">Baixa</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Repetição</label>
              <select
                value={repeat}
                onChange={(e) => setRepeat(e.target.value as RepeatRule)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
              >
                {(Object.keys(REPEAT_LABEL) as RepeatRule[]).map((r) => (
                  <option key={r} value={r}>
                    {REPEAT_LABEL[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Linked Resource Attachment (Book / Video / Quick Workout) */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-3">
            <div>
              <p className="text-sm font-medium text-[#101827] dark:text-white">Ligar conteúdo ao alarme (opcional)</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Quando o alarme tocar, mostra logo o livro, vídeo do YouTube ou treino rápido para começares sem perder tempo.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'none' as const, label: 'Nenhum', icon: X },
                { id: 'book' as const, label: 'Livro', icon: BookOpen },
                { id: 'video' as const, label: 'Vídeo YouTube', icon: Youtube },
                { id: 'workout' as const, label: 'Exercício', icon: Dumbbell },
              ].map((item) => {
                const Icon = item.icon;
                const active = attachType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectAttachType(item.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 px-2 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#101827] dark:bg-[#16A34A] border-[#101827] dark:border-[#16A34A] text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {attachType === 'book' && (
              <div className="rounded-lg bg-slate-50 dark:bg-[#101827]/70 border border-slate-200/80 dark:border-slate-700/80 p-3.5 space-y-3">
                {books.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Escolher da tua biblioteca
                    </label>
                    <select
                      value={selectedBookId}
                      onChange={(e) => {
                        setSelectedBookId(e.target.value);
                        const found = books.find((b) => b.id === e.target.value);
                        if (found && !title.trim()) setTitle(`Ler: ${found.title}`);
                      }}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-2 text-sm text-[#101827] dark:text-white"
                    >
                      <option value="">Ou escreve um livro manualmente abaixo</option>
                      {books.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} ({b.author})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {!selectedBookId && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Nome do livro
                    </label>
                    <input
                      type="text"
                      value={customBookTitle}
                      onChange={(e) => setCustomBookTitle(e.target.value)}
                      placeholder="Ex.: Hábitos Atómicos"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-2 text-sm text-[#101827] dark:text-white"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Tema ou capítulo para ler hoje
                  </label>
                  <input
                    type="text"
                    value={customBookTheme}
                    onChange={(e) => setCustomBookTheme(e.target.value)}
                    placeholder="Ex.: Capítulo 3 — Disciplina e rotina"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-2 text-sm text-[#101827] dark:text-white"
                  />
                </div>
              </div>
            )}

            {attachType === 'video' && (
              <div className="rounded-lg bg-slate-50 dark:bg-[#101827]/70 border border-slate-200/80 dark:border-slate-700/80 p-3.5 space-y-3">
                {videos.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Escolher vídeo guardado
                    </label>
                    <select
                      value={selectedVideoId}
                      onChange={(e) => {
                        setSelectedVideoId(e.target.value);
                        setFetchedVideo(null);
                        const found = videos.find((v) => v.id === e.target.value);
                        if (found && !title.trim()) setTitle(`Assistir: ${found.title.slice(0, 50)}`);
                      }}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-2 text-sm text-[#101827] dark:text-white"
                    >
                      <option value="">Ou cola um link do YouTube abaixo</option>
                      {videos.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {!selectedVideoId && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={customVideoUrl}
                      onChange={(e) => setCustomVideoUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-2 text-sm text-[#101827] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleFetchVideo}
                      disabled={fetchingVideo || !customVideoUrl.trim()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#101827] dark:bg-[#16A34A] px-3.5 py-2 text-xs font-medium text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {fetchingVideo && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Importar</span>
                    </button>
                  </div>
                )}
                {fetchedVideo && (
                  <p className="text-xs text-[#16A34A] font-medium truncate">
                    Importado: {fetchedVideo.title} ({fetchedVideo.channel})
                  </p>
                )}
              </div>
            )}

            {attachType === 'workout' && (
              <div className="rounded-lg bg-slate-50 dark:bg-[#101827]/70 border border-slate-200/80 dark:border-slate-700/80 p-3.5 space-y-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Escolher treino rápido guiado
                </label>
                <select
                  value={selectedWorkoutId}
                  onChange={(e) => {
                    setSelectedWorkoutId(e.target.value);
                    const wk = QUICK_WORKOUTS.find((w) => w.id === e.target.value);
                    if (wk) setTitle(wk.title);
                  }}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-2 text-sm text-[#101827] dark:text-white"
                >
                  {QUICK_WORKOUTS.map((wk) => (
                    <option key={wk.id} value={wk.id}>
                      {wk.title} · {wk.durationMin} min ({wk.location})
                    </option>
                  ))}
                </select>
                {(() => {
                  const wk = QUICK_WORKOUTS.find((w) => w.id === selectedWorkoutId);
                  return wk ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {wk.description} ({wk.exercises.length} exercícios com temporizador integrado)
                    </p>
                  ) : null;
                })()}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Descrição</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Resultado esperado desta atividade"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Notas adicionais</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Materiais ou apontamentos"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2 text-sm text-[#101827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
              />
            </div>
          </div>

          {/* Real alarm, notification & music config */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-[#16A34A]" />
                <div>
                  <p className="text-sm font-medium text-[#101827] dark:text-white">Alarme com música e notificação</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Toca a melodia escolhida ou uma música carregada do teu telemóvel/computador
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={alarmEnabled}
                  onChange={(e) => handleToggleAlarm(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-10 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:bg-[#16A34A] transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-4" />
              </label>
            </div>

            {alarmEnabled && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Hora do alarme</label>
                    <input
                      type="time"
                      value={alarmTime}
                      onChange={(e) => setAlarmTime(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm font-mono text-[#101827] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Antecedência</label>
                    <select
                      value={leadMinutes}
                      onChange={(e) => setLeadMinutes(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white"
                    >
                      <option value={0}>Na hora exata</option>
                      <option value={5}>5 minutos antes</option>
                      <option value={10}>10 minutos antes</option>
                      <option value={15}>15 minutos antes</option>
                      <option value={30}>30 minutos antes</option>
                      <option value={60}>1 hora antes</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Repetição do alerta</label>
                    <select
                      value={alarmRepeat}
                      onChange={(e) => setAlarmRepeat(e.target.value as 'uma_vez' | 'a_cada_5m' | 'diario')}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white"
                    >
                      <option value="uma_vez">Uma vez</option>
                      <option value="a_cada_5m">Repetir a cada 5 min</option>
                      <option value="diario">Diário</option>
                    </select>
                  </div>
                </div>

                {/* Music / Ringtone Selector */}
                <div className="rounded-lg bg-slate-50 dark:bg-[#101827]/70 border border-slate-200/80 dark:border-slate-700/80 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#101827] dark:text-white">
                      <Music className="w-3.5 h-3.5 text-[#16A34A]" />
                      <span>Música / Toque do alarme</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => audioInputRef.current?.click()}
                        disabled={uploadingAudio}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-2.5 py-1 text-[11px] font-medium text-[#101827] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {uploadingAudio ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                        <span>Escolher música</span>
                      </button>
                      <input
                        ref={audioInputRef}
                        type="file"
                        accept="audio/*"
                        onChange={handleAudioUpload}
                        className="hidden"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={alarmTone}
                      onChange={(e) => {
                        stopPreview();
                        setAlarmTone(e.target.value);
                      }}
                      className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-2 text-sm text-[#101827] dark:text-white"
                    >
                      <optgroup label="Melodias integradas">
                        {ALARM_TONES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </optgroup>
                      {customRingtones.length > 0 && (
                        <optgroup label="Minhas músicas carregadas">
                          {customRingtones.map((ct) => (
                            <option key={ct.id} value={ct.id}>
                              {ct.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>

                    <button
                      type="button"
                      onClick={handleTogglePreview}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3.5 py-2 text-xs font-medium text-[#101827] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      {previewPlaying ? <Square className="w-3.5 h-3.5 text-red-500" /> : <Play className="w-3.5 h-3.5 text-[#16A34A]" />}
                      <span>{previewPlaying ? 'Parar' : 'Ouvir'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        stopPreview();
                        onTestAlarm(buildActivityRecord());
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#16A34A]/15 text-[#15803D] dark:text-emerald-400 hover:bg-[#16A34A]/25 px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>Testar alarme</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Mensagem personalizada</label>
                    <input
                      type="text"
                      value={alarmMessage}
                      onChange={(e) => setAlarmMessage(e.target.value)}
                      placeholder="Ex.: Hora de treinar ou ler com foco"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm text-[#101827] dark:text-white"
                    />
                  </div>
                  <label className="flex items-center gap-2.5 pb-2 cursor-pointer text-sm text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={alarmSound}
                      onChange={(e) => setAlarmSound(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#16A34A]"
                    />
                    <span>Reproduzir som/música ao disparar</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#101827] dark:bg-[#16A34A] hover:bg-[#1E293B] dark:hover:bg-[#15803D] px-5 py-2 text-sm font-medium text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {initial?.id
                  ? 'Guardar alterações'
                  : date === tomorrowStr
                  ? 'Guardar para amanhã'
                  : 'Criar atividade'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
