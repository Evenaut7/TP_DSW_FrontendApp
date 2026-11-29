import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useUser } from '@/features/user';
import AuthModal from './AuthModal';
import RegisterModal from './RegisterModal';
import WelcomeModal from './WelcomeModal';
import { AuthPromptContext } from './authPromptContext';

type Dialog = 'login' | 'register' | 'welcome' | null;

/** Owns the sign-in, sign-up and welcome dialogs so that any screen can ask for a session. */
export function AuthPromptProvider({ children }: { children: ReactNode }) {
  const { refreshUser } = useUser();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [welcomeName, setWelcomeName] = useState('');

  // Each dialog also calls onClose after succeeding, so closing only applies to the dialog that asks.
  const close = (which: Dialog) => setDialog((current) => (current === which ? null : current));

  const handleSuccess = async (name: string) => {
    await refreshUser();
    setWelcomeName(name);
    setDialog('welcome');
  };

  return (
    <AuthPromptContext.Provider value={{ openLogin: () => setDialog('login'), isOpen: dialog !== null }}>
      {children}
      {/* Portal: the dialogs stay on top of, and usable over, another open dialog. */}
      {dialog !== null &&
        createPortal(
          <>
            <AuthModal
              show={dialog === 'login'}
              onClose={() => close('login')}
              onOpenRegister={() => setDialog('register')}
              onSuccess={handleSuccess}
            />
            <RegisterModal
              show={dialog === 'register'}
              onClose={() => close('register')}
              onBackToLogin={() => setDialog('login')}
              onSuccess={handleSuccess}
            />
            <WelcomeModal show={dialog === 'welcome'} onClose={() => close('welcome')} userName={welcomeName} />
          </>,
          document.body,
        )}
    </AuthPromptContext.Provider>
  );
}
