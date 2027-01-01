import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '@/styles/tokens.css';
import '@/styles/reset.css';
import '@/styles/utilities.css';
import '@/styles/app.css';
import '@/styles/form-controls.css';
import '@/styles/layout.css';
import '@/styles/schedule.css';
import '@/styles/loading.css';
import '@/styles/user-dropdown.css';
import '@/styles/segment-control.css';
import '@/styles/charts.css';
import '@/config/i18n';
import App from './App.tsx';

// Create a client for React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error: any) => {
        if (error?.status === 429) return false;
        return failureCount < 1;
      },
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
);
