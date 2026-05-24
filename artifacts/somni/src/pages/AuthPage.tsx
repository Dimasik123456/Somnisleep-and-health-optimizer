import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi } from '@/components/Moonagotchi';
import { StarBackground } from '@/components/StarBackground';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';

export default function AuthPage() {
  const { t } = useLanguage();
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
          // Initialize profile
          const { error: profileError } = await supabase.from('profiles').insert({
            id: data.user.id,
            username: email.split('@')[0],
            xp: 0,
            level: 1,
            moon_coins: 0,
            current_theme: 'Midnight',
            accessories: []
          });
          if (profileError && profileError.code !== '23505') { // Ignore unique violation if it exists
            console.error('Profile creation error:', profileError);
          }
        }
      }
    } catch (error: any) {
      toast({
        title: t('error'),
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center relative p-4" data-testid="page-auth">
      <StarBackground />
      
      <div className="w-full max-w-md glass-panel p-8 rounded-3xl relative z-10 animate-in fade-in zoom-in duration-500">
        <div className="flex flex-col items-center mb-8">
          <Moonagotchi sleepHours={7} equippedAccessories={[]} size="md" />
          <h1 className="text-3xl font-bold mt-4 text-center tracking-tight text-white drop-shadow-md">
            {t('appName')}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-white/80">{t('email')}</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-white/5 border-white/20 text-white placeholder:text-white/30"
              data-testid="input-email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-white/80">{t('password')}</Label>
            <Input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-white/5 border-white/20 text-white placeholder:text-white/30"
              data-testid="input-password"
            />
          </div>

          <Button 
            type="submit" 
            className="w-full bg-primary hover:bg-primary/80 text-white mt-6 shadow-[0_0_15px_rgba(139,92,246,0.5)]"
            disabled={loading}
            data-testid="button-submit"
          >
            {loading ? t('loading') : (isLogin ? t('login') : t('register'))}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm text-white/60 hover:text-white transition-colors"
            data-testid="button-toggle-mode"
          >
            {isLogin ? "Don't have an account? Register" : "Already have an account? Log In"}
          </button>
        </div>
      </div>
    </div>
  );
}
