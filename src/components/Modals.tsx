import React from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Dumbbell,
  ExternalLink,
  Music,
  Play,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import type { ActiveAlarm } from '../hooks/useAlarmEngine';
import type { ActivityAttachment } from '../types';
import { SafeImage } from './SafeImage';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger = true,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onCancel}>
      <div
        className="w-full max-w-md rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start gap-3">
          {danger && (
            <div className="shrink-0 mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-[#101827] dark:text-white">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-md p-1 cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#101827] hover:bg-[#1E293B]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface AlarmDialogProps {
  alarm: ActiveAlarm | null;
  isPlaying: boolean;
  onStopSound: () => void;
  onDismiss: () => void;
  onSnooze: (minutes: number) => void;
  onComplete: (activityId: string) => void;
  onOpenAttachment?: (attachment: ActivityAttachment) => void;
}

export const AlarmDialog: React.FC<AlarmDialogProps> = ({
  alarm,
  isPlaying,
  onStopSound,
  onDismiss,
  onSnooze,
  onComplete,
  onOpenAttachment,
}) => {
  if (!alarm) return null;
  const att = alarm.activity.attachment;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        className="w-full max-w-md my-auto rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 p-6 shadow-2xl"
        role="alertdialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`shrink-0 flex h-11 w-11 items-center justify-center rounded-xl bg-[#16A34A]/15 text-[#16A34A] ${isPlaying ? 'animate-pulse' : ''}`}>
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {alarm.isTest ? 'Teste de alarme' : 'Alarme'} · {alarm.triggeredAt}
              </p>
              <h3 className="text-lg font-bold text-[#101827] dark:text-white leading-tight truncate">
                {alarm.activity.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-md p-1 cursor-pointer shrink-0"
            aria-label="Fechar alarme"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{alarm.message}</p>

        {/* Active music control bar */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-[#F1F5F9] dark:bg-[#101827] px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Music className={`w-4 h-4 shrink-0 ${isPlaying ? 'text-[#16A34A]' : 'text-slate-400'}`} />
            <span className="text-xs font-medium text-[#101827] dark:text-slate-200 truncate">
              {alarm.toneLabel}
            </span>
          </div>
          {isPlaying ? (
            <button
              type="button"
              onClick={onStopSound}
              className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>Silenciar</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400 shrink-0">Silenciado</span>
          )}
        </div>

        {/* Attached Resource Card (Book / YouTube Video / Quick Workout) */}
        {att && (
          <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50/70 dark:bg-[#101827]/70">
            {att.type === 'book' && (
              <div className="p-3.5 flex items-center gap-3.5">
                {att.bookCoverUrl ? (
                  <div className="w-12 h-16 rounded-md overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-800">
                    <SafeImage src={att.bookCoverUrl} alt={att.bookTitle || 'Livro'} fallbackType="book" fallbackTitle={att.bookTitle} />
                  </div>
                ) : (
                  <div className="w-12 h-16 rounded-md bg-blue-600/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400">Livro ligado</p>
                  <p className="text-sm font-semibold text-[#101827] dark:text-white truncate">
                    {att.bookTitle || 'Sessão de leitura'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {[att.bookTheme, att.bookAuthor, att.bookCurrentPage ? `Pág. ${att.bookCurrentPage}` : '']
                      .filter(Boolean)
                      .join(' · ') || 'Hora de avançar na leitura'}
                  </p>
                  {onOpenAttachment && (
                    <button
                      type="button"
                      onClick={() => {
                        onStopSound();
                        onOpenAttachment(att);
                        onDismiss();
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] hover:underline cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Abrir biblioteca de livros</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {att.type === 'video' && (
              <div className="flex flex-col">
                {att.videoThumbnailUrl && (
                  <div className="relative aspect-video w-full bg-slate-900">
                    <SafeImage
                      src={att.videoThumbnailUrl}
                      alt={att.videoTitle || 'Vídeo'}
                      fallbackType="video"
                      fallbackTitle={att.videoTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-red-600 dark:text-red-400 inline-flex items-center gap-1">
                      <Youtube className="w-3.5 h-3.5" />
                      <span>Vídeo do YouTube</span>
                    </p>
                    <p className="text-sm font-semibold text-[#101827] dark:text-white truncate mt-0.5">
                      {att.videoTitle || 'Sessão de aprendizagem'}
                    </p>
                    {att.videoChannel && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{att.videoChannel}</p>
                    )}
                  </div>
                  {att.videoUrl && (
                    <a
                      href={att.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onStopSound}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-700 px-3 py-2 text-xs font-semibold text-white transition-colors"
                    >
                      <span>Assistir</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {att.type === 'workout' && (
              <div className="p-3.5 flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center shrink-0">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-medium text-[#16A34A]">
                    Exercício rápido{att.workoutDurationMin ? ` · ${att.workoutDurationMin} min` : ''}
                  </p>
                  <p className="text-sm font-semibold text-[#101827] dark:text-white truncate">
                    {att.workoutTitle || 'Treino guiado'}
                  </p>
                  {att.workoutSummary && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{att.workoutSummary}</p>
                  )}
                  {onOpenAttachment && (
                    <button
                      type="button"
                      onClick={() => {
                        onStopSound();
                        onOpenAttachment(att);
                        onDismiss();
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Iniciar treino guiado</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Adiar alarme</p>
          <div className="grid grid-cols-3 gap-2">
            {[5, 10, 15].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onSnooze(m)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                + {m} min
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          {!alarm.isTest && (
            <button
              type="button"
              onClick={() => {
                onComplete(alarm.activity.id);
                onDismiss();
              }}
              className="flex-1 rounded-lg bg-[#16A34A] hover:bg-[#15803D] py-2.5 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              Marcar concluída
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className={`${alarm.isTest ? 'flex-1' : ''} rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer`}
          >
            {alarm.isTest ? 'Parar e fechar teste' : 'Dispensar'}
          </button>
        </div>
      </div>
    </div>
  );
};
