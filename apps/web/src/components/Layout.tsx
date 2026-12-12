import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { m as motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Keyboard, Search, Settings, Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/lib/auth/AuthContext';
import { openCommandPalette } from '@/lib/command-palette';
import { installGlassInteraction } from '@/lib/glass-interaction';
import { isNavItemActive, isNavPathActive } from '@/lib/navigation';
import { primaryNavItems, secondaryNavItems, type NavItem } from '@/lib/navigation-items';
import { openPersonalizeWizard } from '@/lib/personalize-wizard';
import { adminPath } from '@/router';

import { AddTopicButton } from './AddTopicButton';
import { BottomTabBar } from './BottomTabBar';
import { Breadcrumbs } from './Breadcrumbs';
import { InstallPrompt } from './InstallPrompt';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NavigationPanel } from './NavigationPanel';
import { Onboarding } from './Onboarding';
import { OnlineIndicator } from './OnlineIndicator';
import { PersonalizeWizard } from './PersonalizeWizard';
import { RepositoryLink } from './RepositoryLink';
import { ShortcutsHost, openShortcuts } from './ShortcutsDialog';
import { ThemeToggle } from './ThemeToggle';

import './header.css';

// The sync engine (+merge+codec) lives in an async chunk; a static import here would drag it into
// Layout's eager entry chunk and blow the check:bundle budget. Lazy-load so it only loads for the
// (rare) linked-device case — see SyncIndicator.tsx, which itself imports `useSync` statically.
const SyncIndicator = lazy(() =>
  import('./SyncIndicator').then((module) => ({ default: module.SyncIndicator })),
);

type LayoutProps = {
  children: ReactNode;
};

interface NavLinkProps {
  to: string;
  active: boolean;
  label: string;
  clipped: boolean;
}

const adminNavItem = (path: string): NavItem => ({
  key: 'admin',
  to: path,
  labelKey: 'admin',
  icon: Shield,
  primary: true,
});

// Only the lens moves; typography and hit targets keep their positions.
const ActiveLens = () => {
  const reduce = useReducedMotion();
  return reduce ? (
    <span aria-hidden className="dl-active-lens" />
  ) : (
    <motion.span
      aria-hidden
      layoutId="headerSectionLens"
      className="dl-active-lens"
      transition={{ duration: 0.21, ease: [0.2, 0.75, 0.25, 1] }}
    />
  );
};

const NavLink = ({ to, active, label, clipped }: NavLinkProps) => (
  <Link
    to={to}
    data-nav-link=""
    tabIndex={clipped ? -1 : undefined}
    aria-hidden={clipped ? true : undefined}
    aria-current={!clipped && active ? 'page' : undefined}
    data-glass="nav"
    className={clipped ? 'dl-section-link invisible pointer-events-none' : 'dl-section-link'}
  >
    {active && !clipped && <ActiveLens />}
    <span>{label}</span>
  </Link>
);

const DesktopNav = ({ pathname, showAdminLink }: { pathname: string; showAdminLink: boolean }) => {
  const { t, i18n } = useTranslation('nav');
  const rowRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const links = showAdminLink ? [...primaryNavItems, adminNavItem(adminPath)] : primaryNavItems;
  const [visibleCount, setVisibleCount] = useState(primaryNavItems.length + 1);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const track = trackRef.current;
    if (!row || !track) return;

    let alive = true;
    const update = (): void => {
      if (!alive) return;
      const available = row.getBoundingClientRect().width;
      const bounds = track.getBoundingClientRect();
      const rtl = getComputedStyle(track).direction === 'rtl';
      const nodes = track.querySelectorAll<HTMLElement>(':scope > [data-nav-link]');
      let next = nodes.length;
      for (let index = 0; index < nodes.length; index += 1) {
        const box = nodes.item(index).getBoundingClientRect();
        const extent = rtl ? bounds.right - box.left : box.right - bounds.left;
        if (extent > available + 0.5) {
          next = index;
          break;
        }
      }
      setVisibleCount((current) => (current === next ? current : next));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(row);
    observer.observe(track);
    void document.fonts?.ready.then(update);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [showAdminLink, i18n.language]);

  const menuItems = [
    ...links.slice(visibleCount),
    ...secondaryNavItems.filter((item) => item.to !== '/settings'),
  ];
  const menuActive = menuItems.some((item) => isNavItemActive(pathname, item));

  return (
    <nav aria-label={t('primaryNavigation')} className="hidden min-w-0 flex-1 items-center md:flex">
      <div className="flex min-w-0 flex-1 items-center gap-0.5">
        <div ref={rowRef} className="relative min-w-0 overflow-clip">
          <div ref={trackRef} className="flex w-max items-center gap-0.5">
            {links.map((item, index) => (
              <NavLink
                key={item.key}
                to={item.to}
                active={isNavItemActive(pathname, item)}
                label={t(item.labelKey)}
                clipped={index >= visibleCount}
              />
            ))}
          </div>
        </div>
        <NavigationPanel
          title={t('more')}
          trigger={
            <button
              data-nav-trigger="more"
              type="button"
              className="dl-section-link group gap-1"
              aria-current={menuActive ? 'page' : undefined}
            >
              {menuActive && <ActiveLens />}
              <span>{t('more')}</span>
              <ChevronDown
                size={14}
                aria-hidden
                className="transition-transform duration-fast group-aria-expanded:rotate-180"
              />
            </button>
          }
        >
          {(close) =>
            menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  data-nav-choice=""
                  onClick={close}
                  aria-current={isNavItemActive(pathname, item) ? 'page' : undefined}
                >
                  <Icon size={17} aria-hidden />
                  {t(item.labelKey)}
                </Link>
              );
            })
          }
        </NavigationPanel>
      </div>
    </nav>
  );
};

const githubUrl: string = import.meta.env.VITE_GITHUB_URL ?? '';

export const Layout = ({ children }: LayoutProps) => {
  const { t } = useTranslation('nav');
  useEffect(() => installGlassInteraction(), []);
  const { t: tCommon } = useTranslation('common');
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const { state: authState } = useAuth();
  const showAdminLink = authState.status === 'authenticated' || pathname.startsWith(adminPath);

  // The English alias changes the URL, not which section is selected.
  const sectionPath = pathname.replace(/^\/en(?=\/|$)/, '') || '/';
  const isActive = (path: string): boolean => isNavPathActive(sectionPath, path);

  const handleSearchClick = (): void => {
    if (window.matchMedia('(min-width: 768px)').matches) {
      openCommandPalette();
      return;
    }
    void navigate({ to: '/search' });
  };

  return (
    <div className="min-h-full flex flex-col pb-[calc(var(--mobile-tabbar-h)+var(--safe-bottom)+16px)] md:pb-0">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[var(--z-modal)] focus:rounded-md focus:border focus:border-border-base focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-fg focus:shadow-float focus:outline-none focus:ring-2 focus:ring-accent/50"
      >
        {t('skipToContent', { defaultValue: 'Перейти к содержимому' })}
      </a>
      <header className="sticky top-0 z-[var(--z-nav)] glass-chrome dl-header">
        <div className="mx-auto max-w-layout px-2 min-[365px]:px-[var(--layout-content-gutter)]">
          <div className="flex h-14 min-w-0 items-center justify-between gap-1 sm:gap-2 lg:gap-4">
            <Link
              to="/"
              dir="ltr"
              aria-label=".learn"
              className="dl-brand inline-flex h-11 items-center gap-0.5 shrink-0 rounded-full"
            >
              <span className="font-display font-semibold text-[22px] leading-none text-accent">
                .
              </span>
              <span className="font-display font-semibold text-[21px] leading-none text-fg tracking-tightish">
                l<span>earn</span>
              </span>
            </Link>

            <DesktopNav pathname={sectionPath} showAdminLink={showAdminLink} />

            <div className="dl-header-tools flex items-center shrink-0 gap-1 sm:gap-2">
              <div className="dl-control-strip inline-flex items-center">
                <button
                  type="button"
                  onClick={handleSearchClick}
                  aria-label={t('openSearch')}
                  title={t('openSearch')}
                  data-glass="nav"
                  className="dl-action inline-flex gap-2 xl:px-3"
                >
                  <Search size={18} aria-hidden />
                  <span className="hidden text-[13px] xl:inline">{t('openSearch')}</span>
                </button>
                <button
                  type="button"
                  onClick={openShortcuts}
                  aria-label={t('openShortcuts')}
                  title={t('openShortcuts')}
                  data-glass="nav"
                  className="dl-action hidden lg:inline-flex"
                >
                  <Keyboard size={18} aria-hidden />
                </button>
                <RepositoryLink />
                <LanguageSwitcher />
                <ThemeToggle />
                <Link
                  to="/settings"
                  aria-label={t('settings')}
                  title={t('settings')}
                  data-glass="nav"
                  className="dl-action hidden md:inline-flex"
                  aria-current={isActive('/settings') ? 'page' : undefined}
                >
                  <Settings size={18} aria-hidden />
                </Link>
              </div>
              <div className="dl-status flex items-center gap-1 empty:hidden">
                <OnlineIndicator />
                <Suspense fallback={null}>
                  <SyncIndicator />
                </Suspense>
              </div>
              <AddTopicButton />
            </div>
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="flex-1 mx-auto w-full max-w-layout px-[var(--layout-content-gutter)] py-8 outline-none"
      >
        <div className="mb-4">
          <Breadcrumbs />
        </div>
        {children}
      </main>

      <footer className="mt-12 rule-double-b border-t border-border-base bg-surface/60">
        <div className="mx-auto max-w-layout px-[var(--layout-content-gutter)] py-6 flex items-center justify-between gap-3">
          <span className="text-xs text-fg-subtle">{t('brandTagline')}</span>
          {githubUrl ? (
            <a
              href={githubUrl}
              className="text-xs text-fg-subtle hover:text-fg transition-colors"
              target="_blank"
              rel="noreferrer"
            >
              {tCommon('github')}
            </a>
          ) : null}
        </div>
      </footer>

      <BottomTabBar />
      <ShortcutsHost />
      <InstallPrompt />
      <Onboarding onDismiss={openPersonalizeWizard} />
      <PersonalizeWizard />
    </div>
  );
};
