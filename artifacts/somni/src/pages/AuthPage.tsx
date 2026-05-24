import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { translations, Language, TranslationKey } from '@/i18n/translations';
import { Moonagotchi } from '@/components/Moonagotchi';
import { StarBackground } from '@/components/StarBackground';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';

export default function AuthPage() {
  const [lang, setLangState] = useState<Language>(
    () => (localStorage.getItem('somni_lang') as Language) || 'en'
  );
  const t = (key: TranslationKey): string => translations[lang][key] || key;

  const toggleLang = () => {
    const next: Language = lang === 'en' ? 'ua' : 'en';
    setLangState(next);
    localStorage.setItem('somni_lang', next);
  };

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.user) {
          const { error: profileError } = await supabase.from('profiles').insert({
            id: data.user.id,
            username: email.split('@')[0],
            xp: 0,
            level: 1,
            moon_coins: 0,
            current_theme: 'Midnight',
            accessories: [],
          });
          if (profileError && profileError.code !== '23505') {
            console.error('Profile creation error:', profileError);
          }
        }
      }
    } catch (error: any) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center relative p-4 bg-[#0d0b14]" data-testid="page-auth">
      <StarBackground />

      <button
        onClick={toggleLang}
        className="absolute top-4 right-4 z-20 text-xs font-bold text-white/60 hover:text-white bg-white/8 hover:bg-white/15 border border-white/10 rounded-lg px-2.5 py-1.5 transition-all"
        data-testid="button-lang"
      >
        {lang === 'en' ? '🇺🇦 UA' : '🇬🇧 EN'}
      </button>

      <div className="w-full max-w-sm bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 relative z-10 shadow-2xl animate-in fade-in zoom-in duration-500">
        <div className="flex flex-col items-center mb-8">
          <Moonagotchi sleepHours={7} equippedAccessories={[]} size="md" />
          <h1 className="text-2xl font-bold mt-4 text-center tracking-tight text-white">
            {t('appName')}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-white/70 text-sm">{t('email')}</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-white/5 border-white/15 text-white placeholder:text-white/25 focus:border-primary/60 rounded-xl"
              data-testid="input-email"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-white/70 text-sm">{t('password')}</Label>
            <Input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-white/5 border-white/15 text-white placeholder:text-white/25 focus:border-primary/60 rounded-xl"
              data-testid="input-password"
            />
          </div>

          <Button
            type="submit"
            className="w-full bg-primary hover:bg-primary/85 text-white mt-2 rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.4)] h-11"
            disabled={loading}
            data-testid="button-submit"
          >
            {loading ? t('loading') : (isLogin ? t('login') : t('register'))}
          </Button>
        </form>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm text-white/50 hover:text-white/80 transition-colors"
            data-testid="button-toggle-mode"
          >
            {isLogin ? t('noAccount') : t('alreadyAccount')}
          </button>
        </div>
      </div>
    </div>
  );
}
