import { createContext } from 'react';

export interface AuthPrompt {
  /** Opens the sign-in dialog, from which an account can also be created. */
  openLogin: () => void;
  /** Whether any of the account dialogs is on screen. */
  isOpen: boolean;
}

export const AuthPromptContext = createContext<AuthPrompt | null>(null);
