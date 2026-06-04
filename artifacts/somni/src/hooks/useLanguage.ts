import { useApp } from '@/contexts/AppContext';
import { translations, TranslationKey } from '@/i18n/translations';

export function useLanguage() {
  const { language, setLanguage } = useApp();

  const t = (key: TranslationKey): string => {
    return (translations[language] as any)[key] || (translations['en'] as any)[key] || key;
  };

  return { t, language, setLanguage };
}
