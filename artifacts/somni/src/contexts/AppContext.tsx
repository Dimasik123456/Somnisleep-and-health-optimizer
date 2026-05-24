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
  language: Language;
  setLanguage: (lang: Language) => void;
  refreshProfile: () => Promise<void>;
  loading: boolean;
}

const AppContext = createContext<AppContextType>({
  profile: null,
  language: 'en',
  setLanguage: () => {},
  refreshProfile: async () => {},
  loading: true,
});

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
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
        
      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching profile:', error);
      } else if (data) {
        setProfile(data as UserProfile);
        
        // Apply theme if not default
        if (data.current_theme === 'Aurora') {
          document.documentElement.style.setProperty('--primary', '180 100% 50%'); // Teal
        } else if (data.current_theme === 'Nebula') {
          document.documentElement.style.setProperty('--primary', '300 100% 60%'); // Pink/Purple
        } else if (data.current_theme === 'Solstice') {
          document.documentElement.style.setProperty('--primary', '30 100% 50%'); // Orange/Gold
        } else {
          // Default Midnight
          document.documentElement.style.removeProperty('--primary');
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  return (
    <AppContext.Provider value={{ profile, language, setLanguage, refreshProfile, loading }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
