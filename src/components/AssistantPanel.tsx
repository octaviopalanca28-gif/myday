import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Plus, Check, Trash2, Loader2 } from 'lucide-react';
import type { Activity, AssistantMessage, Book, Goal, Habit, SuggestedActivity, UserProfile } from '../types';
import { AREA_CONFIG, PRIORITY_LABEL } from '../constants';
import { api } from '../utils/api';
import { genId, toDateStr, toTimeStr } from '../utils/date';

interface AssistantPanelProps {
  open: boolean;
  onClose: () => void;
  token: string;
  user: UserProfile;
  activities: Activity[];
  goals: Goal[];
  habits: Habit[];
  books: Book[];
  messages: AssistantMessage[];
  onUpdateMessages: (next: AssistantMessage[]) => void;
  onApplySuggestion: (suggestion: SuggestedActivity) => void;
}

const QUICK_PROMPTS = [
  'Organiza o meu dia de hoje nos horários livres.',
  'Quais devem ser as minhas 3 prioridades hoje?',
  'Analisa a minha produtividade e sugere melhorias.',
  'Prepara o planeamento equilibrado para amanhã.',
];

export const AssistantPanel: React.FC<AssistantPanelProps> = ({
  open,
  onClose,
  token,
  user,
  activities,
  goals,
  habits,
  books,
  messages,
  onUpdateMessages,
  onApplySuggestion,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appliedKeys, setAppliedKeys] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  if (!open) return null;

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    setError(null);
    setInput('');

    const userMsg: AssistantMessage = {
      id: genId(),
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    const withUser = [...messages, userMsg];
    onUpdateMessages(withUser);
    setLoading(true);

    try {
      const today = toDateStr();
      const contextSummary = {
        activities: activities.slice(0, 40).map((a) => ({
          title: a.title,
          date: a.date,
          startTime: a.startTime,
          endTime: a.endTime,
          category: a.category,
          priority: a.priority,
          completed: a.completed,
        })),
        goals: goals.slice(0, 20).map((g) => ({
          title: g.title,
          horizon: g.horizon,
          area: g.area,
          deadline: g.deadline,
          progress: `${g.currentValue}/${g.targetValue} ${g.unit}`,
          completed: g.completed,
        })),
        habits: habits.slice(0, 20).map((h) => ({
          title: h.title,
          area: h.area,
          daysLogged: h.completedDates.length,
        })),
        books: books.slice(0, 15).map((b) => ({
          title: b.title,
          status: b.status,
          progress: `${b.currentPage}/${b.totalPages}`,
          dailyGoal: b.dailyGoal,
        })),
        wakeTime: user.wakeTime,
        sleepTime: user.sleepTime,
      };

      const res = await api.askAssistant(token, {
        prompt: trimmed,
        todayDate: today,
        currentTime: toTimeStr(),
        contextSummary,
        history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
      });

      const assistantMsg: AssistantMessage = {
        id: genId(),
        role: 'assistant',
        text: res.reply,
        suggestions: res.suggestions,
        createdAt: new Date().toISOString(),
      };
      onUpdateMessages([...withUser, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao comunicar com o assistente inteligente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45" onClick={onClose}>
      <aside
        className="w-full max-w-lg h-full bg-white dark:bg-[#101827] border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-semibold text-[#101827] dark:text-white">
              Assistente Inteligente
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Propõe melhorias sem alterar a rotina sem a tua confirmação
            </p>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => onUpdateMessages([])}
                className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Limpar conversa"
                aria-label="Limpar conversa"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Fechar assistente"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {messages.length === 0 ? (
            <div className="space-y-5 py-6">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                O assistente analisa as tuas tarefas, metas, hábitos e livros reais para sugerir horários livres, prioridades e melhorias na rotina.
              </p>
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Sugestões rápidas</p>
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#101827] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className={msg.role === 'user' ? 'flex justify-end' : 'space-y-3'}>
                <div
                  className={
                    msg.role === 'user'
                      ? 'max-w-[85%] rounded-xl bg-[#101827] dark:bg-[#1E293B] text-white px-4 py-2.5 text-sm leading-relaxed'
                      : 'text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap'
                  }
                >
                  {msg.text}
                </div>

                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Propostas para a tua rotina (requer autorização)
                    </p>
                    {msg.suggestions.map((sug, idx) => {
                      const key = `${msg.id}-${idx}`;
                      const isApplied = appliedKeys.has(key);
                      const areaMeta = AREA_CONFIG[sug.category] || AREA_CONFIG.pessoal;
                      return (
                        <div
                          key={key}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#1E293B] p-3.5 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#101827] dark:text-white">{sug.title}</p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              {sug.date} · {sug.startTime}–{sug.endTime} · {areaMeta.label} · {PRIORITY_LABEL[sug.priority]}
                            </p>
                            {sug.description && (
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{sug.description}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={isApplied}
                            onClick={() => {
                              onApplySuggestion(sug);
                              setAppliedKeys((prev) => new Set(prev).add(key));
                            }}
                            className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                              isApplied
                                ? 'bg-[#16A34A]/15 text-[#16A34A] cursor-default'
                                : 'bg-[#16A34A] text-white hover:bg-[#15803D]'
                            }`}
                          >
                            {isApplied ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                            <span>{isApplied ? 'Adicionada' : 'Aplicar'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#16A34A]" />
              <span>A analisar a tua rotina e prioridades...</span>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pede ajuda para organizar o dia ou prioridades..."
            disabled={loading}
            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3.5 py-2.5 text-sm text-[#101827] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center h-10 w-10 rounded-lg bg-[#101827] dark:bg-[#16A34A] text-white hover:opacity-90 disabled:opacity-40 cursor-pointer shrink-0"
            aria-label="Enviar mensagem"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
};
