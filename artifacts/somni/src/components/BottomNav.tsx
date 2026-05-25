import { Link, useLocation } from 'wouter';
import { Moon, BarChart2, Wind, RotateCcw, Droplets, ShoppingBag, Trophy, Users } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

export function BottomNav() {
  const [location] = useLocation();
  const { t } = useLanguage();

  const navItems = [
    { href: '/log',       icon: Moon,        label: t('logSleep') },
    { href: '/dashboard', icon: BarChart2,   label: t('dashboard') },
    { href: '/relax',     icon: Wind,        label: t('relax') },
    { href: '/cycles',    icon: RotateCcw,   label: t('cycles') },
    { href: '/nutrition', icon: Droplets,    label: t('nutrition') },
    { href: '/shop',      icon: ShoppingBag, label: t('shop') },
    { href: '/badges',    icon: Trophy,      label: t('badges') },
    { href: '/friends',   icon: Users,       label: t('friends') },
  ];

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md glass-panel border-t border-white/10 pb-safe z-50 bg-[#0d0b14]/80 backdrop-blur-xl">
      <div className="flex justify-around items-center h-[72px]">
        {navItems.map(({ href, icon: Icon, label }) => {
          const isActive =
            location === href ||
            (href === '/dashboard' && location === '/');
          return (
            <Link
              key={href}
              href={href}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2 h-full"
            >
              <div
                className={`p-1.5 rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'bg-primary/25 text-primary scale-110'
                    : 'text-white/40 hover:text-white/70'
                }`}
              >
                <Icon size={19} />
              </div>
              <span
                className={`text-[9px] leading-tight transition-colors ${
                  isActive ? 'text-primary font-semibold' : 'text-white/35'
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
