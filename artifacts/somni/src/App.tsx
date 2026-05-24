import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
import NotFound from "@/pages/not-found";
import { LogOut, Globe } from "lucide-react";

const queryClient = new QueryClient();

function Header() {
  const { signOut } = useAuth();
  const { profile } = useApp();
  const { language, setLanguage, t } = useLanguage();

  const toggleLang = () => {
    setLanguage(language === 'en' ? 'ua' : 'en');
  };

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-white/10 px-4 py-3 flex justify-between items-center bg-background/80 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={toggleLang} className="text-white/80 hover:text-white rounded-full">
          <Globe className="w-5 h-5" />
        </Button>
        <div className="flex flex-col">
          <span className="text-sm font-bold text-white leading-tight">{profile?.username || 'Somni'}</span>
          <span className="text-xs text-primary font-medium">{profile?.current_theme || 'Midnight'} Theme</span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="bg-white/10 px-3 py-1 rounded-full flex items-center gap-1.5 border border-white/10">
          <span className="text-yellow-400 text-sm">🪙</span>
          <span className="text-white text-sm font-bold">{profile?.moon_coins || 0}</span>
        </div>
        <Button variant="ghost" size="icon" onClick={signOut} className="text-white/60 hover:text-red-400 rounded-full">
          <LogOut className="w-5 h-5" />
        </Button>
      </div>
    </header>
  );
}

function MainApp() {
  return (
    <div className="min-h-[100dvh] flex flex-col relative max-w-md mx-auto overflow-hidden shadow-2xl bg-background border-x border-white/5">
      <StarBackground />
      <Header />
      
      <main className="flex-1 overflow-y-auto z-10 custom-scrollbar">
        <Switch>
          <Route path="/" component={DashboardPage} />
          <Route path="/dashboard" component={DashboardPage} />
          <Route path="/log" component={LogPage} />
          <Route path="/relax" component={RelaxPage} />
          <Route path="/shop" component={ShopPage} />
          <Route path="/badges" component={BadgesPage} />
          <Route component={NotFound} />
        </Switch>
      </main>

      <BottomNav />
    </div>
  );
}

function Root() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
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
  );
}

export default App;
