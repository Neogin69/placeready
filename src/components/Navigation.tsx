import { motion } from 'framer-motion';
import { ArrowUpRight, BarChart3, Gauge, Home, ShieldCheck, User } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

export type AppRoute = 'landing' | 'auth' | 'setup' | 'home' | 'predict' | 'result' | 'profile' | 'admin';

interface NavigationProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  isSignedIn: boolean;
  isAdmin: boolean;
  hasResult: boolean;
}

export function TopNav({ route, onNavigate, isSignedIn, isAdmin, hasResult }: NavigationProps) {
  const showSignedInLinks = isSignedIn && route !== 'setup';

  const links: Array<{ id: AppRoute; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'predict', label: 'Predict' },
    ...(hasResult ? [{ id: 'result' as AppRoute, label: 'Result' }] : []),
    { id: 'profile', label: 'Profile' },
    ...(isAdmin ? [{ id: 'admin' as AppRoute, label: 'Admin' }] : []),
  ];

  const isHeroHeader = route === 'landing' || route === 'auth' || route === 'setup';

  return (
    <header
      className={`sticky top-0 z-40 h-16 transition-colors ${
        isHeroHeader
          ? 'bg-transparent border-b border-transparent'
          : 'border-b border-slate-900/[0.06] dark:border-white/[0.08] frosted-nav'
      }`}
    >
      <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate(isSignedIn ? 'home' : 'landing')}
          className="text-[18px] font-bold tracking-[-0.03em] text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] flex items-center"
        >
          PlaceReady
        </button>

        {showSignedInLinks ? (
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-900/[0.05] dark:border-white/[0.08]"
          >
            {links.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative whitespace-nowrap shrink-0 min-h-[36px] px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300/80 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white dark:bg-white/[0.14] shadow-xs border border-slate-900/[0.06] dark:border-teal-300/20"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>
        ) : (
          <div className="hidden md:block" />
        )}

        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle />
          {!isSignedIn && route !== 'auth' && (
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="pr-btn-primary min-h-[40px] px-5 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Sign in</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function BottomTabBar({
  route,
  onNavigate,
  isAdmin,
  hasResult,
}: {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  isAdmin: boolean;
  hasResult: boolean;
}) {
  const tabs: Array<{ id: AppRoute; label: string; icon: typeof Gauge }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'predict', label: 'Predict', icon: Gauge },
    ...(hasResult ? [{ id: 'result' as AppRoute, label: 'Result', icon: BarChart3 }] : []),
    { id: 'profile', label: 'Profile', icon: User },
    ...(isAdmin ? [{ id: 'admin' as AppRoute, label: 'Admin', icon: ShieldCheck }] : []),
  ];

  const gridClass =
    tabs.length === 5
      ? 'grid-cols-5'
      : tabs.length === 4
        ? 'grid-cols-4'
        : tabs.length === 3
          ? 'grid-cols-3'
          : 'grid-cols-2';

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-slate-900/[0.08] dark:border-white/[0.1] frosted-bar pb-[env(safe-area-inset-bottom)]"
    >
      <div className={`grid ${gridClass} h-full max-w-md mx-auto`}>
        {tabs.map((tab) => {
          const active = route === tab.id;
          const Icon = tab.icon;
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onNavigate(tab.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-[#2563EB] dark:text-[#2DD4BF]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2.2 : 1.75} />
              <span>{tab.label}</span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
