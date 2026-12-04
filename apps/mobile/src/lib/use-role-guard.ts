import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from './auth';
import type { Role } from './types';

export function useRequireRole(role: Role) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && (!user || user.role !== role)) {
      router.replace({
        pathname: '/login',
        params: { role: role === 'ADMIN' ? 'ADMIN' : 'DRIVER' },
      });
    }
  }, [isLoading, user, role, router]);

  return { user, isLoading };
}
