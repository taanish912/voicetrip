'use client';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useTripStore } from '@/store/tripStore';
import HomeScreen from '@/components/screens/HomeScreen';
import ListenScreen from '@/components/screens/ListenScreen';
import RoutesScreen from '@/components/screens/RoutesScreen';
import MapScreen from '@/components/screens/MapScreen';
import BookingScreen from '@/components/screens/BookingScreen';
import HistoryScreen from '@/components/screens/HistoryScreen';
import ProfileScreen from '@/components/screens/ProfileScreen';
import NavBar from '@/components/NavBar';

export default function App() {
  const { screen } = useTripStore();
  // The splash renders identically on the server and first client render.
  const [showLaunch, setShowLaunch] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowLaunch(false), 1950);
    return () => window.clearTimeout(timer);
  }, []);

  const activeScreen = (() => {
    switch (screen) {
      case 'home': return <HomeScreen />;
      case 'listen': return <ListenScreen />;
      case 'routes': return <RoutesScreen />;
      case 'map': return <MapScreen />;
      case 'booking': return <BookingScreen />;
      case 'history': return <HistoryScreen />;
      case 'profile': return <ProfileScreen />;
      default: return <HomeScreen />;
    }
  })();

  return (
    <main className="min-h-screen bg-[#111] flex items-center justify-center p-4">
      <div
        className="relative flex flex-col bg-black overflow-hidden"
        style={{
          width: 'min(390px, 100vw)',
          height: 'min(844px, 100svh)',
          borderRadius: 'clamp(0px, 3vw, 44px)',
          border: '1px solid #2a2a2a',
          boxShadow: '0 40px 80px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,255,255,.06)',
        }}
      >
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 z-30 bg-black pointer-events-none"
          style={{ width: 120, height: 32, borderRadius: '0 0 18px 18px' }}
        />
        <div className="absolute inset-0 flex min-h-0 flex-col" style={{ paddingTop: 44 }}>
          {/* The active screen occupies only the space above the persistent tab bar. */}
          <div className="relative min-h-0 flex-1 overflow-hidden">
            {activeScreen}
          </div>
          <NavBar />
        </div>

        {showLaunch && (
          <div className="launch-screen absolute inset-0 z-[100] flex flex-col items-center justify-center bg-black" role="status" aria-label="VoiceTrip is starting">
            <div className="flex flex-col items-center justify-center px-8">
              <Image
                src="/brand/voicetrip-symbol.png"
                alt=""
                width={148}
                height={91}
                priority
                className="launch-mark h-[76px] w-auto object-contain"
              />
              <Image
                src="/brand/voicetrip-wordmark.png"
                alt="VoiceTrip"
                width={629}
                height={157}
                priority
                className="launch-wordmark mt-7 h-auto w-[188px] object-contain"
              />
              <p className="launch-tagline mt-3 text-[9px] font-semibold tracking-[0.22em] text-[#8E8E93]">ONE VOICE. EVERY WAY TO MOVE.</p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
