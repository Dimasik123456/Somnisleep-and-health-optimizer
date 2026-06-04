import { Switch, Route, Router as WouterRouter, useLocation, Link } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AppDataProvider, useApp } from "@/contexts/AppContext";
import { useLanguage } from "@/hooks/useLanguage";
import { StarBackground } from "@/components/StarBackground";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";

import AuthPage from "@/pages/AuthPage";
import LogPage from "@/pages/LogPage";
import DashboardPage from "@/pages/DashboardPage";
import RelaxPage from "@/pages/RelaxPage";
import ShopPage from "@/pages/ShopPage";
import BadgesPage from "@/pages/BadgesPage";
import CyclesPage from "@/pages/CyclesPage";
import NutritionPage from "@/pages/NutritionPage";
import FriendsPage from "@/pages/FriendsPage";
import ProfilePage from "@/pages/ProfilePage";
import NotFound from "@/pages/not-found";
import { SetupBanner } from "@/components/SetupBanner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LogOut, ChevronRight, Settings, X } from "lucide-react";
import { useState as useSettingsState } from "react";

const queryClient = new QueryClient();

function Header() {
  const { signOut } = useAuth();
  const { profile } = useApp();
  const { language, setLanguage } = useLanguage();
  const [showSettings, setShowSettings] = useSettingsState(false);

  const LANGS = [
    { code: 'en' as const, flag: '🇬🇧', label: 'English' },
    { code: 'ua' as const, flag: '🇺🇦', label: 'Українська' },
    { code: 'ru' as const, flag: '🇷🇺', label: 'Русский' },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/8 px-4 py-2.5 flex justify-between items-center bg-[#0d0b14]/85 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowSettings(true)}
            className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-white bg-white/8 hover:bg-white/15 border border-white/10 rounded-lg transition-all"
          >
            <Settings className="w-4 h-4" />
          </button>
          <Link href="/profile">
            <div className="flex flex-col leading-tight group cursor-pointer">
              <div className="flex items-center gap-1">
                <span className="text-sm font-bold text-white group-hover:text-primary transition-colors">
                  {profile?.username || 'Somni'}
                </span>
                <ChevronRight className="w-3 h-3 text-white/30 group-hover:text-primary/60 transition-colors" />
              </div>
              <span className="text-[10px] text-primary/80">{profile?.current_theme || 'Midnight'}</span>
            </div>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <div className="bg-white/8 px-3 py-1.5 rounded-xl flex items-center gap-1.5 border border-white/10">
            <span className="text-yellow-400 text-xs">🪙</span>
            <span className="text-white text-sm font-bold">{profile?.moon_coins ?? 0}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            className="text-white/40 hover:text-red-400 rounded-xl w-8 h-8"
            data-testid="button-signout"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {showSettings && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center px-4 pb-8" onClick={() => setShowSettings(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-md bg-[#13111e] border border-white/10 rounded-3xl p-6 space-y-5 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                {language === 'ua' ? 'Налаштування' : language === 'ru' ? 'Настройки' : 'Settings'}
              </h2>
              <button onClick={() => setShowSettings(false)} className="w-8 h-8 flex items-center justify-center text-white/40 hover:text-white bg-white/8 rounded-xl transition-all">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">
                {language === 'ua' ? 'Мова' : language === 'ru' ? 'Язык' : 'Language'}
              </p>
              <div className="flex flex-col gap-2">
                {LANGS.map(lang => (
                  <button
                    key={lang.code}
                    onClick={() => { setLanguage(lang.code); setShowSettings(false); }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all text-left ${
                      language === lang.code
                        ? 'bg-primary/20 border-primary/40 text-white'
                        : 'bg-white/5 border-white/8 text-white/50 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="text-xl">{lang.flag}</span>
                    <span className="text-sm font-semibold">{lang.label}</span>
                    {language === lang.code && (
                      <span className="ml-auto text-primary text-xs font-bold">✓</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const pageTransition = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -8 },
};

function AnimatedRoutes() {
  const [location] = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location}
        variants={pageTransition}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="min-h-full"
      >
        <Switch>
          <Route path="/" component={DashboardPage} />
          <Route path="/dashboard" component={DashboardPage} />
          <Route path="/log" component={LogPage} />
          <Route path="/relax" component={RelaxPage} />
          <Route path="/cycles" component={CyclesPage} />
          <Route path="/nutrition" component={NutritionPage} />
          <Route path="/shop" component={ShopPage} />
          <Route path="/badges" component={BadgesPage} />
          <Route path="/friends" component={FriendsPage} />
          <Route path="/profile" component={ProfilePage} />
          <Route component={NotFound} />
        </Switch>
      </motion.div>
    </AnimatePresence>
  );
}

function MainApp() {
  const { tablesReady } = useApp();

  return (
    <div className="relative min-h-[100dvh] w-full flex justify-center bg-[#0d0b14]">
      <StarBackground />
      <div className="relative z-10 w-full max-w-md flex flex-col min-h-[100dvh] border-x border-white/5 shadow-2xl">
        <Header />
        {!tablesReady && <SetupBanner />}
        <main
          className="flex-1 overflow-y-auto pb-14"
          style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(139,92,246,0.3) transparent' }}
        >
          <AnimatedRoutes />
        </main>
        <BottomNav />
      </div>
    </div>
  );
}

function Root() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#0d0b14]">
        <div className="w-12 h-12 border-3 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <AuthPage />;
  }

  return (
    <AppDataProvider>
      <MainApp />
    </AppDataProvider>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Root />
            </WouterRouter>
          </AuthProvider>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
