import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getDataProvider, IS_DEMO_MODE } from '@/services/dataProvider';
import type { UserProfile, UserRole } from '@/types/models';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  demoVersion: number;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  register: (input: {
    email: string;
    password: string;
    displayName: string;
    role: UserRole;
    district: string;
  }) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  resetDemo: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoVersion, setDemoVersion] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const provider = await getDataProvider();
        const current = await provider.getCurrentUser();
        if (active) setUser(current);
      } catch (err) {
        console.error('[AuthProvider] failed to restore session', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const provider = await getDataProvider();
    const profile = await provider.signIn(email, password);
    setUser(profile);
    return profile;
  }, []);

  const register = useCallback(
    async (input: {
      email: string;
      password: string;
      displayName: string;
      role: UserRole;
      district: string;
    }) => {
      const provider = await getDataProvider();
      const profile = await provider.register(input);
      setUser(profile);
      return profile;
    },
    []
  );

  const signOut = useCallback(async () => {
    const provider = await getDataProvider();
    await provider.signOut();
    setUser(null);
  }, []);

  const resetDemo = useCallback(async () => {
    const provider = await getDataProvider();
    provider.resetDemoState?.();
    const current = await provider.getCurrentUser();
    setUser(current);
    setDemoVersion((v) => v + 1);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode: IS_DEMO_MODE,
        demoVersion,
        signIn,
        register,
        signOut,
        resetDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
