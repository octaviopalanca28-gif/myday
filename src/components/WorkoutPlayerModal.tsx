import React, { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from 'lucide-react';
import type { QuickWorkout } from '../workouts';
import { startAlarmPlayback } from '../utils/alarmAudio';

interface WorkoutPlayerModalProps {
  workout: QuickWorkout | null;
  onClose: () => void;
  onCompleteWorkout?: (workout: QuickWorkout) => void;
}

export const WorkoutPlayerModal: React.FC<WorkoutPlayerModalProps> = ({
  workout,
  onClose,
  onCompleteWorkout,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!workout) return;
    setStepIndex(0);
    setSecondsLeft(workout.exercises[0]?.durationSec || 45);
    setRunning(false);
    setFinished(false);
  }, [workout]);

  useEffect(() => {
    if (!running || !workout || finished) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          startAlarmPlayback('sino', { loop: false, volume: 0.45 });
          if (stepIndex + 1 < workout.exercises.length) {
            const nextIdx = stepIndex + 1;
            setStepIndex(nextIdx);
            return workout.exercises[nextIdx].durationSec;
          } else {
            setRunning(false);
            setFinished(true);
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, workout, stepIndex, finished]);

  if (!workout) return null;

  const current = workout.exercises[stepIndex];
  const next = workout.exercises[stepIndex + 1];
  const totalSec = current?.durationSec || 1;
  const pct = Math.min(100, Math.max(0, Math.round(((totalSec - secondsLeft) / totalSec) * 100)));
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const goTo = (idx: number) => {
    if (idx < 0 || idx >= workout.exercises.length) return;
    setStepIndex(idx);
    setSecondsLeft(workout.exercises[idx].durationSec);
    setFinished(false);
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg my-auto rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
          <div>
            <p className="text-[11px] font-medium text-[#16A34A] font-mono">
              {workout.durationMin} min · {workout.location}
            </p>
            <h3 className="font-display text-lg font-bold text-[#101827] dark:text-white leading-tight">
              {workout.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Fechar treino"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {finished ? (
            <div className="py-8 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#16A34A]/15 text-[#16A34A]">
                <Check className="w-7 h-7" />
              </div>
              <h4 className="font-display text-xl font-bold text-[#101827] dark:text-white">
                Treino concluído!
              </h4>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Completaste todos os {workout.exercises.length} exercícios de {workout.title}. Excelente consistência!
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onCompleteWorkout?.(workout);
                    onClose();
                  }}
                  className="rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-5 py-2.5 text-sm font-medium text-white cursor-pointer"
                >
                  Registar como feito
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStepIndex(0);
                    setSecondsLeft(workout.exercises[0]?.durationSec || 45);
                    setFinished(false);
                    setRunning(false);
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Repetir treino
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  <span>
                    Exercício {stepIndex + 1} de {workout.exercises.length}
                  </span>
                  <span>{current?.repsHint}</span>
                </div>
                <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${workout.exercises.length}, minmax(0, 1fr))` }}>
                  {workout.exercises.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => goTo(i)}
                      aria-label={`Ir para exercício ${i + 1}`}
                      className={`h-1.5 rounded-full transition-colors cursor-pointer ${
                        i < stepIndex
                          ? 'bg-[#16A34A]'
                          : i === stepIndex
                          ? 'bg-[#101827] dark:bg-white'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Countdown ring */}
              <div className="flex flex-col items-center text-center">
                <div className="relative flex items-center justify-center w-40 h-40">
                  <svg className="w-40 h-40 -rotate-90" viewBox="0 0 148 148">
                    <circle
                      cx="74"
                      cy="74"
                      r={radius}
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="transparent"
                      className="text-slate-100 dark:text-slate-700"
                    />
                    <circle
                      cx="74"
                      cy="74"
                      r={radius}
                      stroke="#16A34A"
                      strokeWidth="8"
                      fill="transparent"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <span className="absolute font-mono text-3xl font-bold tabular-nums text-[#101827] dark:text-white">
                    {mm}:{ss}
                  </span>
                </div>

                <h4 className="mt-4 font-display text-xl font-bold text-[#101827] dark:text-white">
                  {current?.name}
                </h4>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-sm leading-relaxed">
                  {current?.tip}
                </p>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => goTo(stepIndex - 1)}
                  disabled={stepIndex === 0}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  aria-label="Exercício anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSecondsLeft(current.durationSec)}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Reiniciar temporizador"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-6 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{running ? 'Pausar' : 'Iniciar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (stepIndex + 1 < workout.exercises.length) {
                      goTo(stepIndex + 1);
                    } else {
                      setRunning(false);
                      setFinished(true);
                    }
                  }}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Próximo exercício"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {next && (
                <div className="rounded-lg bg-[#F1F5F9] dark:bg-[#101827] px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">A seguir:</span>
                  <span className="font-medium text-[#101827] dark:text-slate-200 truncate">{next.name}</span>
                  <span className="font-mono tabular-nums text-slate-400 shrink-0">{next.durationSec}s</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
