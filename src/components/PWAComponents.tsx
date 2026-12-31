import React, { useState } from 'react';
import { Download, Smartphone, X, WifiOff } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({ variant = 'full' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'compact') return null;
    return (
      <p className="text-sm text-[#16A34A] font-medium">
        A aplicação já está instalada neste dispositivo.
      </p>
    );
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'compact'
            ? 'inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-2 rounded-lg bg-[#101827] dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-[#101827] hover:bg-[#1E293B] dark:hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        {isIOS ? <Smartphone className="w-4 h-4" /> : <Download className="w-4 h-4" />}
        <span>{isIOS ? 'Instalar no iOS' : 'Instalar aplicação'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowGuide(false)}>
          <div
            className="w-full max-w-md rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-lg font-semibold text-[#101827] dark:text-white">Instalar MYDAY no dispositivo</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-md cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isIOS ? (
              <ol className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed list-decimal list-inside">
                <li>No Safari, toca no ícone <strong>Partilhar</strong> na barra inferior.</li>
                <li>Desce na lista e escolhe <strong>Adicionar ao ecrã principal</strong>.</li>
                <li>Confirma tocando em <strong>Adicionar</strong> para usar o MYDAY em ecrã inteiro.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed list-decimal list-inside">
                <li>No Chrome ou Edge, clica no ícone de instalação na barra de endereço.</li>
                <li>Em Android, abre o menu do navegador e toca em <strong>Instalar aplicação</strong>.</li>
                <li>O MYDAY abrirá como aplicação dedicada com suporte offline para consulta.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-lg bg-[#101827] dark:bg-white py-2.5 text-sm font-medium text-white dark:text-[#101827] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Modo offline — a mostrar dados em cache local.</span>
    </div>
  );
};
