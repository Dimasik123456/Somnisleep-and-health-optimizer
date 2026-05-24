import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './AuthContext';
import { Language } from '@/i18n/translations';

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
  const [tablesReady, setTablesReady] = useState(true);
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
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) {
        if (error.code === 'PGRST205') {
          // Tables don't exist yet — show setup banner
          setTablesReady(false);
        } else if (error.code !== 'PGRST116') {
          // PGRST116 = row not found (first login), not an error
          console.error('Profile error:', error.message);
        }
      } else if (data) {
        setTablesReady(true);
        setProfile(data as UserProfile);
        applyTheme(data.current_theme);
      }
    } catch (e) {
      console.error('refreshProfile unexpected error:', e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  return (
    <AppContext.Provider value={{ profile, tablesReady, language, setLanguage, refreshProfile, loading }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
