import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import RootNavigator from '@/navigation/RootNavigator';
import { supabase } from '@/api/supabase';

/**
 * App
 *
 * Root application component that sets up:
 * - TanStack Query for server state management
 * - Navigation (RootNavigator handles auth state)
 * - Supabase configuration validation
 */

// Configure TanStack Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
    mutations: {
      retry: 1,
    },
  },
});

const App: React.FC = () => {
  useEffect(() => {
    // Validate Supabase configuration on app start
    const validateConfig = async () => {
      try {
        await supabase.auth.getSession();
        console.log('Supabase configured and ready');
      } catch (error) {
        console.error('Supabase configuration error:', error);
      }
    };

    validateConfig();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <RootNavigator />
    </QueryClientProvider>
  );
};

export default App;
