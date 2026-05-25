import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { Language } from '@/i18n/translations';
import { getProfile, createProfile } from '@/lib/api';

export interface UserProfile {
  id: string;
  username: string | null;
  xp: number;
  level: number;
  moon_coins: number;
  current_theme: string;
  accessories: string[];
}

interface AppContextType {
  profile: UserProfile | null;
  tablesReady: boolean;
  language: Language;
  setLanguage: (lang: Language) => void;
  refreshProfile: () => Promise<void>;
  loading: boolean;
}

const AppContext = createContext<AppContextType>({
  profile: null,
  tablesReady: true,
  language: 'en',
  setLanguage: () => {},
  refreshProfile: async () => {},
  loading: true,
});

function applyTheme(theme: string) {
  const map: Record<string, string> = {
    Aurora: '180 100% 45%',
    Nebula: '300 85% 58%',
    Solstice: '30 100% 50%',
  };
  if (map[theme]) {
    document.documentElement.style.setProperty('--primary', map[theme]);
  } else {
    document.documentElement.style.removeProperty('--primary');
  }
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem('somni_lang') as Language) || 'en';
  });
  const [loading, setLoading] = useState(true);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('somni_lang', lang);
  };

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      let data: UserProfile;
      try {
        data = await getProfile();
      } catch (raw: unknown) {
        // Normalize non-Error exceptions from Supabase or network layer
        const e = raw instanceof Error ? raw : new Error(String(raw));
        if ((e as any).status === 404) {
          const username = user.email?.split('@')[0] ?? null;
          data = await createProfile({ username: username ?? undefined });
        } else {
          throw e;
        }
      }
      setProfile(data);
      applyTheme(data.current_theme);
    } catch (raw: unknown) {
      const e = raw instanceof Error ? raw : new Error(String(raw));
      console.error('refreshProfile error:', e.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    // Explicit .catch so the Promise returned by refreshProfile never becomes an
    // unhandled rejection if something unforeseen slips through the inner try/catch.
    refreshProfile().catch((err: unknown) => {
      console.error('refreshProfile unhandled:', err instanceof Error ? err.message : String(err));
    });
  }, [refreshProfile]);

  return (
    <AppContext.Provider value={{ profile, tablesReady: true, language, setLanguage, refreshProfile, loading }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
