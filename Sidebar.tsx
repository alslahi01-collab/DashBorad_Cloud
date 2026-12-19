import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/dashboard';
import { IconAsset } from './IconAsset';
import { assetUrl } from '../utils/assetUrl';

interface SidebarProps {
  lang: Language;
  expanded: boolean;
  onSetExpanded: (expanded: boolean) => void;
  connectionOpen: boolean;
  onToggleConnection: () => void;
  targetsOpen: boolean;
  onToggleTargets: () => void;
  onToggleLanguage: () => void;
  statsEnabled: boolean;
  onToggleStatistics: () => void;
  connectionButtonRef: React.RefObject<HTMLButtonElement | null>;
  view: 'main' | 'custom';
  onChangeView: (view: 'main' | 'custom') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  lang,
  expanded,
  onSetExpanded,
  connectionOpen,
  onToggleConnection,
  targetsOpen,
  onToggleTargets,
  onToggleLanguage,
  statsEnabled,
  onToggleStatistics,
  connectionButtonRef,
  view,
  onChangeView,
}) => {
  const sidebarRef = useRef<HTMLElement>(null);
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';

  useEffect(() => {
    if (!expanded) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target as Node)) {
        onSetExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [expanded, onSetExpanded]);

  const navItems: Array<{
    id: string;
    label: string;
    icon: string;
    active: boolean;
    onClick: () => void;
    ref?: React.RefObject<HTMLButtonElement | null>;
    badge?: string;
  }> = [
    {
      id: 'connection',
      label: t.sidebar.connection,
      icon: 'sidebar-connection.svg',
      active: connectionOpen,
      onClick: onToggleConnection,
      ref: connectionButtonRef,
    },
    {
      id: 'targets',
      label: t.sidebar.targets,
      icon: 'sidebar-targets.svg',
      active: targetsOpen,
      onClick: onToggleTargets,
    },
    {
      id: 'language',
      label: t.sidebar.language,
      icon: 'sidebar-language.svg',
      active: false,
      onClick: onToggleLanguage,
      badge: lang === 'en' ? 'EN' : 'AR',
    },
    {
      id: 'statistics',
      label: t.sidebar.statistics,
      icon: 'sidebar-statistics.svg',
      active: statsEnabled,
      onClick: onToggleStatistics,
      badge: statsEnabled ? 'ON' : 'OFF',
    },
    {
      id: 'dashboards',
      label: view === 'custom' ? t.sidebar.mainDashboard : t.sidebar.dashboards,
      icon: 'sidebar-dashboards.svg',
      active: view === 'custom',
      onClick: () => onChangeView(view === 'custom' ? 'main' : 'custom'),
    },
  ];

  // Connection and targets belong to the main dashboard only.
  const visibleItems =
    view === 'custom'
      ? navItems.filter((item) => item.id !== 'connection' && item.id !== 'targets')
      : navItems;

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        ref={sidebarRef}
        onMouseLeave={() => onSetExpanded(false)}
        style={{
          background: 'linear-gradient(180deg, #7D1828 0%, #4A0E18 55%, #2A0810 100%)',
        }}
        className={`hidden lg:flex fixed top-0 bottom-0 start-0 z-40 flex-col justify-between text-white shadow-xl transition-[width] duration-200 smooth-ease select-none ${
          expanded ? 'w-[236px]' : 'w-[72px]'
        }`}
        aria-label="Dashboard controls"
      >
        <div className="flex flex-col gap-2 p-3">
          {/* Logo + Expand/Collapse trigger */}
          <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-white/15">
            <button
              type="button"
              onClick={() => onSetExpanded(!expanded)}
              className="flex items-center gap-3 min-w-0 rounded-xl p-1.5 hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-white"
              title={expanded ? t.sidebar.collapse : t.sidebar.expand}
              aria-label={expanded ? t.sidebar.collapse : t.sidebar.expand}
            >
              <img
                src={assetUrl('assets/aistudio/__________________cda7952a.png')}
                alt="DRC"
                className="h-8 w-auto max-w-[46px] object-contain shrink-0"
              />
              {expanded && (
                <span className="text-sm font-bold tracking-tight whitespace-nowrap truncate">
                  DRC Analytics
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onSetExpanded(!expanded)}
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-white"
              aria-label={expanded ? t.sidebar.collapse : t.sidebar.expand}
            >
              {expanded ? (
                isRtl ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )
              ) : isRtl ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Navigation controls — NO Exit/Close button */}
          <nav className="flex flex-col gap-1.5">
            {visibleItems.map((item) => (
              <button
                key={item.id}
                ref={item.ref}
                type="button"
                onClick={item.onClick}
                title={item.label}
                className={`group flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap ${
                  item.active
                    ? 'bg-white/20 text-white shadow-sm'
                    : 'text-white/85 hover:bg-white/12 hover:text-white'
                } ${expanded ? 'justify-between' : 'justify-center'}`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <IconAsset name={item.icon} alt={item.label} className="w-5 h-5" />
                  {expanded && <span className="truncate">{item.label}</span>}
                </span>
                {expanded && item.badge && (
                  <span className="text-[11px] font-mono tabular-nums-western px-1.5 py-0.5 rounded bg-white/15 text-white/95 shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-3 border-t border-white/10">
          <div className={`flex items-center ${expanded ? 'justify-between px-2' : 'justify-center'} text-[11px] text-white/65`}>
            {expanded ? <span>DRC Protection</span> : <span>DRC</span>}
          </div>
        </div>
      </aside>

      {/* Mobile compact toolbar (keeps <=15% mobile height) */}
      <div
        style={{
          background: 'linear-gradient(90deg, #7D1828 0%, #4A0E18 65%, #2A0810 100%)',
        }}
        className="lg:hidden sticky top-0 z-40 flex items-center justify-between gap-2 px-3 py-2 text-white shadow-md"
      >
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={assetUrl('assets/aistudio/__________________cda7952a.png')}
            alt="DRC"
            className="h-6 w-auto object-contain shrink-0"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {visibleItems.map((item) => (
            <button
              key={item.id}
              ref={item.id === 'connection' ? undefined : undefined}
              type="button"
              onClick={item.onClick}
              title={item.label}
              aria-label={item.label}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                item.active ? 'bg-white/25 text-white' : 'bg-white/10 text-white/90 hover:bg-white/20'
              }`}
            >
              <IconAsset name={item.icon} alt={item.label} className="w-4 h-4" />
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
