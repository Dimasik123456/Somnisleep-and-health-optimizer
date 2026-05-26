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
  date_of_birth: string | null;
  gender: string | null;
  current_skin: string;
  owned_skins: string[];
  current_face: string;
  owned_faces: string[];
  owned_accessories: string[];
  owned_themes: string[];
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

const THEME_CONFIG: Record<string, { primary: string; bodyClass: string }> = {
  midnight: { primary: '258 75% 60%', bodyClass: 'theme-midnight' },
  aurora:   { primary: '165 90% 42%', bodyClass: 'theme-aurora'   },
  pixel8:   { primary: '210 100% 56%', bodyClass: 'theme-pixel8'  },
  aero:     { primary: '205 100% 50%', bodyClass: 'theme-aero'    },
  vaporwave:{ primary: '300 100% 60%', bodyClass: 'theme-vaporwave'},
  matrix:   { primary: '120 100% 40%', bodyClass: 'theme-matrix'  },
  nebula:   { primary: '290 85% 58%', bodyClass: 'theme-nebula'   },
  solstice: { primary: '30 100% 50%',  bodyClass: 'theme-solstice' },
};

const ALL_THEME_CLASSES = Object.values(THEME_CONFIG).map(c => c.bodyClass);

function applyTheme(theme: string) {
  const key = theme.toLowerCase();
  const cfg = THEME_CONFIG[key];
  ALL_THEME_CLASSES.forEach(cls => document.body.classList.remove(cls));
  if (cfg) {
    document.documentElement.style.setProperty('--primary', cfg.primary);
    document.body.classList.add(cfg.bodyClass);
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
        const e = raw instanceof Error ? raw : new Error(String(raw));
        if ((e as any).status === 404) {
          // Read pending registration extras stored by AuthPage on signup
          let pendingReg: { username?: string; date_of_birth?: string | null; gender?: string | null } = {};
          try {
            const stored = localStorage.getItem('somni_pending_reg');
            if (stored) pendingReg = JSON.parse(stored);
          } catch { /* ignore */ }

          const fallbackUsername = pendingReg.username ?? (user.email?.split('@')[0] ? `@${user.email!.split('@')[0]}` : null);
          data = await createProfile({
            username: fallbackUsername ?? undefined,
            date_of_birth: pendingReg.date_of_birth ?? undefined,
            gender: pendingReg.gender ?? undefined,
          });
          localStorage.removeItem('somni_pending_reg');
        } else {
          throw e;
        }
      }
      setProfile(data as UserProfile);
      applyTheme(data.current_theme);
    } catch (raw: unknown) {
      const e = raw instanceof Error ? raw : new Error(String(raw));
      console.error('refreshProfile error:', e.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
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
