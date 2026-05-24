import { Link, useLocation } from 'wouter';
import { Moon, BarChart2, Wind, ShoppingBag, Trophy } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

export function BottomNav() {
  const [location] = useLocation();
  const { t } = useLanguage();

  const navItems = [
    { href: '/log', icon: Moon, label: t('logSleep') },
    { href: '/dashboard', icon: BarChart2, label: t('dashboard') },
    { href: '/relax', icon: Wind, label: t('relax') },
    { href: '/shop', icon: ShoppingBag, label: t('shop') },
    { href: '/badges', icon: Trophy, label: t('badges') },
  ];

  return (
    <nav className="fixed bottom-0 w-full glass-panel border-t border-white/10 pb-safe z-50">
      <div className="flex justify-around items-center h-16">
        {navItems.map(({ href, icon: Icon, label }) => {
          const isActive = location === href || (href === '/dashboard' && location === '/');
          return (
            <Link key={href} href={href} className="flex-1 flex flex-col items-center justify-center gap-1">
              <div className={`p-2 rounded-xl transition-all duration-300 ${isActive ? 'bg-primary/20 text-primary scale-110' : 'text-muted-foreground hover:text-white hover:bg-white/5'}`}>
                <Icon size={20} />
              </div>
              <span className={`text-[10px] transition-colors ${isActive ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
