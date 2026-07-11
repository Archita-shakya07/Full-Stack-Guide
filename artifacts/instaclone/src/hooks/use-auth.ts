import { useGetCurrentUser, useLogout } from '@workspace/api-client-react';
import { useLocation } from 'wouter';
import { useEffect, useState } from 'react';

export function useAuth() {
  const { data: user, isLoading, error, refetch } = useGetCurrentUser({
    query: {
      retry: false,
      staleTime: 5 * 60 * 1000,
    }
  });

  const [_, setLocation] = useLocation();

  const isLoggedOut = error && (error as any).status === 401;

  useEffect(() => {
    if (isLoggedOut) {
      setLocation('/login');
    }
  }, [isLoggedOut, setLocation]);

  return {
    user,
    isLoading,
    isLoggedOut,
    refetch,
    isAuthenticated: !!user,
  };
}
