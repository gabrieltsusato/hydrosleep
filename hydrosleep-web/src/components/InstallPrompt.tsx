import { Download, Share, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'hs_install_dismissed';

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === '1');

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

  if (standalone || dismissed || (!deferred && !isIOS)) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1');
    setDismissed(true);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
  };

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-sm">
      <Download size={20} className="mt-0.5 shrink-0 text-sky-400" aria-hidden />
      <div className="flex-1">
        <p className="font-semibold">Instale o HydroSleep</p>
        {deferred ? (
          <button type="button" onClick={install} className="btn mt-2 bg-sky-500 px-4 py-2 text-white">
            Adicionar à tela inicial
          </button>
        ) : (
          <p className="mt-0.5 text-muted">
            Toque em <Share size={14} className="mx-0.5 inline align-text-bottom" aria-hidden />
            <strong> Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.
          </p>
        )}
      </div>
      <button type="button" onClick={dismiss} aria-label="Dispensar" className="rounded-lg p-1 text-muted">
        <X size={18} aria-hidden />
      </button>
    </div>
  );
}
