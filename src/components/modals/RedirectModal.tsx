import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';

interface RedirectModalProps {
  show: boolean;
  redirectTo?: string;
  title?: string;
  message?: string;
  buttonText?: string;
}

/** Blocking dialog with a single way out: it sends the user to `redirectTo`. */
export default function RedirectModal({
  show,
  redirectTo = '/',
  title = 'Acceso Restringido',
  message = 'Debes iniciar sesión para ver tu perfil',
  buttonText = 'Ir a Página Principal',
}: RedirectModalProps) {
  const navigate = useNavigate();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!show) return;
    buttonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') navigate(redirectTo);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [show, redirectTo, navigate]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
      {/* The backdrop ignores clicks on purpose: the page behind is not available. */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="redirect-modal-title"
        aria-describedby="redirect-modal-message"
        className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-xl max-w-md w-full p-6 flex flex-col items-center gap-4 text-center"
      >
        <div className="p-4 rounded-full bg-red-100 dark:bg-red-900/30">
          <Lock className="w-8 h-8 text-red-600 dark:text-red-400" />
        </div>
        <h2 id="redirect-modal-title" className="text-xl font-bold text-slate-900 dark:text-white">
          {title}
        </h2>
        <p id="redirect-modal-message" className="text-slate-600 dark:text-slate-300">
          {message}
        </p>
        <button
          ref={buttonRef}
          type="button"
          onClick={() => navigate(redirectTo)}
          className="px-6 py-2.5 rounded-lg bg-primary hover:bg-accent text-white font-semibold transition-colors"
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
}
