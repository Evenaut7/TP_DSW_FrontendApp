import { useContext } from 'react';
import { AuthPromptContext } from './authPromptContext';

export function useAuthPrompt() {
  const prompt = useContext(AuthPromptContext);
  if (!prompt) throw new Error('useAuthPrompt must be used within AuthPromptProvider');
  return prompt;
}
