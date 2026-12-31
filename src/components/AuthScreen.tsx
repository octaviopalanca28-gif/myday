import React, { useState } from 'react';
import { Moon, Sun, ArrowRight, Eye, EyeOff, Loader2, Lock, Wrench } from 'lucide-react';
import { APP_IMAGES, VISUAL_PROFILE_OPTIONS } from '../constants';
import { api } from '../utils/api';
import type { AppConfig, AuthResponse, ThemeMode, VisualProfile } from '../types';
import { SafeImage } from './SafeImage';

interface AuthScreenProps {
  theme: ThemeMode;
  appConfig?: AppConfig | null;
  onToggleTheme: () => void;
  onAuthenticated: (auth: AuthResponse) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ theme, appConfig, onToggleTheme, onAuthenticated }) => {
  const registrationsPaused = appConfig ? !appConfig.allowNewRegistrations : false;
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [visualProfile, setVisualProfile] = useState<VisualProfile>('balanced');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({
              name: name.trim(),
              email: email.trim(),
              password,
              roleTitle: roleTitle.trim(),
              visualProfile,
            })
          : await api.login({ email: email.trim(), password });
      onAuthenticated(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocorreu um erro ao autenticar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F1F5F9] dark:bg-[#0B1120] text-[#101827] dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Left Visual Column */}
      <div className="relative lg:w-[54%] min-h-[260px] lg:min-h-screen overflow-hidden bg-[#101827]">
        <SafeImage
          src={APP_IMAGES.heroWorkspace}
          alt="Secretária minimalista ao nascer do sol"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101827]/95 via-[#101827]/55 to-[#101827]/35" />

        <div className="relative z-10 h-full flex flex-col justify-between p-8 lg:p-14">
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-bold tracking-tight text-white">MYDAY</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
              aria-label="Alternar tema"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <div className="max-w-lg mt-12 lg:mt-0">
            <h1
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Organiza o teu tempo. Desenvolve a tua vida.
            </h1>
            <p className="mt-4 text-base text-slate-200 leading-relaxed">
              {appConfig?.welcomeMessage?.trim()
                ? appConfig.welcomeMessage
                : 'Rotina estruturada, alarmes reais, biblioteca de livros e vídeos, metas, hábitos, controlo financeiro, diário pessoal e assistente inteligente numa única aplicação privada.'}
            </p>
            <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-300">
              <span>Mental</span>
              <span aria-hidden="true">·</span>
              <span>Físico</span>
              <span aria-hidden="true">·</span>
              <span>Espiritual</span>
              <span aria-hidden="true">·</span>
              <span>Profissional</span>
              <span aria-hidden="true">·</span>
              <span>Dados privados por conta</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white dark:bg-[#101827]">
        <div className="hidden lg:flex justify-end">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Modo claro' : 'Modo escuro'}</span>
          </button>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8">
          <h2 className="font-display text-2xl font-bold text-[#101827] dark:text-white tracking-tight">
            {mode === 'register' ? 'Criar a tua conta MYDAY' : 'Iniciar sessão'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {mode === 'register'
              ? 'Os teus dados ficam guardados de forma permanente e isolada na tua conta.'
              : 'Acede à tua rotina, biblioteca, objetivos e relatórios pessoais.'}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B]">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#101827] text-[#101827] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[#101827] dark:hover:text-white'
              }`}
            >
              Criar conta
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#101827] text-[#101827] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[#101827] dark:hover:text-white'
              }`}
            >
              Entrar
            </button>
          </div>

          {appConfig?.maintenanceMode && (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
              <Wrench className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Modo de manutenção ativo</p>
                <p className="mt-0.5 opacity-90">
                  {appConfig.maintenanceMessage || 'A aplicação está em atualização. Apenas o administrador tem acesso total neste momento.'}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && registrationsPaused && (
              <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F1F5F9] dark:bg-[#1E293B] px-3.5 py-3 text-xs text-slate-700 dark:text-slate-200">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div className="flex-1">
                  <p className="font-semibold">Novos registos temporariamente pausados</p>
                  <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                    O administrador pausou a criação de novas contas. Se já tens conta, inicia sessão normalmente.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className="mt-2 font-semibold text-[#16A34A] hover:underline cursor-pointer"
                  >
                    Ir para Iniciar sessão
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Nome completo
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Miguel Fernandes"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3.5 py-2.5 text-sm text-[#101827] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50 focus:border-[#16A34A]"
                  />
                </div>
                <div>
                  <label htmlFor="auth-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Foco principal ou profissão (opcional)
                  </label>
                  <input
                    id="auth-role"
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="Ex.: Empreendedor, Estudante, Gestor"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3.5 py-2.5 text-sm text-[#101827] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50 focus:border-[#16A34A]"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Perfil visual das fotografias
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {VISUAL_PROFILE_OPTIONS.map((opt) => {
                      const active = visualProfile === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setVisualProfile(opt.id)}
                          className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#101827] dark:bg-[#16A34A] border-[#101827] dark:border-[#16A34A] text-white'
                              : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {VISUAL_PROFILE_OPTIONS.find((o) => o.id === visualProfile)?.description}. Podes alterar depois nas Definições.
                  </p>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                E-mail
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@exemplo.com"
                autoComplete="email"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3.5 py-2.5 text-sm text-[#101827] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50 focus:border-[#16A34A]"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Palavra-passe
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Mínimo de 6 caracteres' : 'A tua palavra-passe'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3.5 py-2.5 pr-10 text-sm text-[#101827] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/50 focus:border-[#16A34A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label={showPass ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || (mode === 'register' && registrationsPaused)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#101827] dark:bg-[#16A34A] hover:bg-[#1E293B] dark:hover:bg-[#15803D] py-2.5 text-sm font-medium text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>{mode === 'register' ? 'Começar agora' : 'Entrar no MYDAY'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-400 dark:text-slate-500">
          MYDAY · Organiza o teu tempo. Desenvolve a tua vida.
        </p>
      </div>
    </div>
  );
};
