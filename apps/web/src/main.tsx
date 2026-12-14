import { queryClient } from '@/api';
import App from '@/App';
import { ErrorBoundary } from '@/components';
import '@/styles/global.scss';
import '@fontsource-variable/orbitron';
import '@fontsource/rajdhani/400.css';
import '@fontsource/rajdhani/500.css';
import '@fontsource/rajdhani/600.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'react-hot-toast';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <App />
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: {
              background: 'var(--color-surface-solid)',
              color: 'var(--color-white)',
              border: '1px solid var(--color-border-strong)',
              borderLeft: '3px solid var(--color-accent)',
              borderRadius: '2px',
              boxShadow: 'var(--glow-md)',
              fontFamily: 'var(--font-body)',
              fontSize: '1.05rem',
              letterSpacing: '0.02em',
            },
          }}
        />
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
);
