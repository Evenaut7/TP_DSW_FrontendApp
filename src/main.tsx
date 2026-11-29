//import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import './styles/PageLayout.css';
import { RouterProvider } from 'react-router-dom';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import 'bootstrap-icons/font/bootstrap-icons.css';
import { Toaster } from 'react-hot-toast';
import ErrorModalManager from '@/components/modals/ErrorModal';
import 'maplibre-gl/dist/maplibre-gl.css';
import { router } from './router.tsx';
import { UserProvider } from '@/features/user';
import { AuthPromptProvider } from '@/features/auth';
import { ThemeProvider } from './context/ThemeContext';
import { ConfirmProvider } from './context/ConfirmProvider';
import 'leaflet/dist/leaflet.css';

createRoot(document.getElementById('root')!).render(
  <ThemeProvider>
    <UserProvider>
      <ConfirmProvider>
        <AuthPromptProvider>
          <RouterProvider router={router} />
        </AuthPromptProvider>
        <Toaster position="top-right" />
        <ErrorModalManager />
      </ConfirmProvider>
    </UserProvider>
  </ThemeProvider>,
);
