'use client';
import { useTripStore, Screen } from '@/store/tripStore';

type NavItem = { screen: Screen; label: string; icon: 'home' | 'routes' | 'map' | 'history' };
const NAV: NavItem[] = [
  { screen: 'home', label: 'Home', icon: 'home' },
  { screen: 'routes', label: 'Routes', icon: 'routes' },
  { screen: 'map', label: 'Map', icon: 'map' },
  { screen: 'history', label: 'History', icon: 'history' },
];
const SCREENS_WITH_NAV: Screen[] = ['home', 'routes', 'map', 'history'];

function NavGlyph({ type, active }: { type: NavItem['icon']; active: boolean }) {
  const common = { stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (type === 'home') return (
    <svg viewBox="0 0 24 24" width="23" height="23" fill="none" aria-hidden="true">
      <path d="M3.8 10.6 12 3.8l8.2 6.8v9.2H14.7v-6h-5.4v6H3.8z" {...common} fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.12 : 0} />
    </svg>
  );
  if (type === 'routes') return (
    <svg viewBox="0 0 24 24" width="25" height="23" fill="none" aria-hidden="true">
      <path d="M3.5 7.2h10.1c2.1 0 2.8 2.7 5 2.7h2M17.5 6l3.1 3.9-3.1 2.7M20.5 16.8H10.4c-2.1 0-2.8-2.7-5-2.7h-2M6.5 18l-3.1-3.9 3.1-2.7" {...common} />
    </svg>
  );
  if (type === 'map') return (
    <svg viewBox="0 0 24 24" width="24" height="23" fill="none" aria-hidden="true">
      {/* VoiceTrip location pin: a clean pin silhouette with the brand waveform inside. */}
      <path d="M12 22s7.2-6.5 7.2-13A7.2 7.2 0 1 0 4.8 9c0 6.5 7.2 13 7.2 13Z" {...common} />
      <path d="M7.7 9.6h2l1.25-3 2.05 6.1 1.55-3h1.7" stroke="#67E8F9" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
  return (
    <svg viewBox="0 0 24 24" width="24" height="23" fill="none" aria-hidden="true">
      <path d="M3.5 5.1c2.7-.9 5.2-.5 8.5 1.6v13c-3.3-2.1-5.8-2.5-8.5-1.6zM20.5 5.1c-2.7-.9-5.2-.5-8.5 1.6v13c3.3-2.1 5.8-2.5 8.5-1.6z" {...common} />
      <path d="m14.3 11.8 1.6 1.6 3-3.3" {...common} />
    </svg>
  );
}

export default function NavBar() {
  const { screen, setScreen } = useTripStore();
  if (!SCREENS_WITH_NAV.includes(screen)) return null;

  return (
    <nav
      aria-label="Main navigation"
      className="relative z-20 flex min-h-[76px] flex-shrink-0 border-t border-[#38383A] pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      style={{ background: 'rgba(0,0,0,0.94)', backdropFilter: 'blur(20px)' }}
    >
      {NAV.map(n => {
        const active = screen === n.screen;
        return (
          <button
            key={n.screen}
            onClick={() => setScreen(n.screen)}
            aria-current={active ? 'page' : undefined}
            className={`flex-1 flex flex-col items-center gap-[5px] py-1 transition-colors ${active ? 'text-[#007AFF]' : 'text-[#8E8E93]'}`}
          >
            <NavGlyph type={n.icon} active={active} />
            <span className="text-[10px] font-medium">{n.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
