'use client';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useTripStore } from '@/store/tripStore';
import MicIcon from '@/components/MicIcon';
import { VOICE_LANGUAGES } from '@/lib/languages';

function ProfileGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.7" />
      <path d="M5.2 20c.55-3.45 3.05-5.45 6.8-5.45s6.25 2 6.8 5.45" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export default function HomeScreen() {
  const { setScreen, language, setLanguage, origin, originSource, setOrigin, originCoordinates, setCurrentLocation, clearConversation, profile } = useTripStore();
  const [locationEditorOpen, setLocationEditorOpen] = useState(false);
  const [locationDraft, setLocationDraft] = useState(origin);
  const [locationError, setLocationError] = useState('');
  const [locationStatus, setLocationStatus] = useState<'checking' | 'locating' | 'resolved' | 'denied' | 'error'>('checking');
  const locationRequestRef = useRef(false);
  const manualOverrideRef = useRef(false);

  const detectCurrentLocation = useCallback((showErrors = true) => {
    if (locationRequestRef.current) return;
    if (!('geolocation' in navigator)) {
      setLocationStatus('error');
      if (showErrors) setLocationError('This browser does not support device location. You can enter your starting point instead.');
      return;
    }

    locationRequestRef.current = true;
    if (showErrors) manualOverrideRef.current = false;
    setLocationStatus('locating');
    setLocationError('');

    navigator.geolocation.getCurrentPosition(async position => {
      if (manualOverrideRef.current) {
        locationRequestRef.current = false;
        return;
      }
      const coordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracyMeters: position.coords.accuracy,
        capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
      };
      setCurrentLocation('Current location', coordinates, showErrors);
      setLocationStatus('resolved');

      try {
        const response = await fetch('/api/location/reverse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ latitude: coordinates.latitude, longitude: coordinates.longitude }),
          signal: AbortSignal.timeout(8000),
        });
        if (response.ok) {
          const data = await response.json();
          if (!manualOverrideRef.current && typeof data.label === 'string' && data.label.trim()) setCurrentLocation(data.label.trim(), coordinates, showErrors);
        }
      } catch {
        // Coordinates remain usable if reverse geocoding is unavailable.
      } finally {
        locationRequestRef.current = false;
      }
    }, error => {
      locationRequestRef.current = false;
      if (error.code === error.PERMISSION_DENIED) {
        setLocationStatus('denied');
        if (showErrors) setLocationError('Location access is blocked. Allow location in your browser settings, or enter an address below.');
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        setLocationStatus('error');
        if (showErrors) setLocationError('Your device could not determine its location. Try again or enter an address.');
      } else {
        setLocationStatus('error');
        if (showErrors) setLocationError('Location lookup timed out. Please try again.');
      }
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 120000 });
  }, [setCurrentLocation]);

  // On first Home mount, restore an explicit manual origin or request device location.
  // This runs once per mounted Home screen; precise coordinates remain in memory only.
  useEffect(() => {
    if (originCoordinates) {
      setLocationStatus('resolved');
      return;
    }

    try {
      const savedRecord = window.localStorage.getItem('voicetrip-origin-v2');
      let savedLabel: string | null = null;
      if (savedRecord) {
        try { savedLabel = (JSON.parse(savedRecord) as { label?: string }).label ?? null; }
        catch { savedLabel = null; }
      }
      // Migrate the earlier plain-string key when no v2 label is available.
      savedLabel = savedLabel || window.localStorage.getItem('voicetrip-origin-v1');
      // Any explicitly saved place—including Koramangala—is authoritative.
      // Do not request GPS on top of a saved starting point.
      if (typeof savedLabel === 'string' && savedLabel.trim()) {
        setOrigin(savedLabel.trim(), 'saved');
        setLocationStatus('resolved');
        return;
      }
    } catch {
      // Continue to device location detection.
    }

    const timer = window.setTimeout(() => detectCurrentLocation(false), 250);
    return () => window.clearTimeout(timer);
    // The initial device-location check must not rerun when a user manually edits their origin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openLocationEditor() {
    setLocationDraft(origin);
    setLocationError('');
    setLocationEditorOpen(true);
  }

  function saveLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextOrigin = locationDraft.trim();
    if (!nextOrigin) {
      setLocationError('Enter an area, address or landmark.');
      return;
    }
    manualOverrideRef.current = true;
    setOrigin(nextOrigin, 'saved');
    setLocationEditorOpen(false);
    setLocationError('');
  }

  function handleMic() {
    clearConversation();
    setScreen('listen');
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-black">
      {/* Branded header */}
      <div className="flex flex-shrink-0 items-center justify-between px-6 pt-4 pb-0">
        <Image
          src="/brand/voicetrip-wordmark.png"
          alt="VoiceTrip"
          width={629}
          height={157}
          priority
          className="h-[31px] w-auto object-contain"
        />
        <button
          onClick={() => setScreen('profile')}
          aria-label="Open profile"
          title="Profile"
          className="flex h-[38px] w-[38px] items-center justify-center overflow-hidden rounded-[12px] border border-[#38383A] bg-[#1C1C1E] text-[#D1D1D6] transition-colors hover:bg-[#2C2C2E]"
        >
          {profile.profilePicture ? (
            // User-selected photo remains local to this browser in the prototype.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
          ) : (
            <ProfileGlyph />
          )}
        </button>
      </div>

      {/* Scrollable content area. The language selector is deliberately outside it. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-3" style={{ scrollbarWidth: 'none' }}>
        <div className="mt-5 mb-1 text-[13px] text-[#8E8E93]">
          {profile.name.trim() ? `Good morning, ${profile.name.trim()}` : 'Good morning'}
        </div>
        <div className="mb-3 text-[34px] font-bold leading-tight tracking-tight">Where to?</div>

        <div className="mb-4 self-start">
          <div className="mb-2 flex items-center gap-3">
            <span className="text-[10px] font-semibold tracking-[0.12em] text-[#8E8E93]">{originSource === 'device' ? 'CURRENT LOCATION · GPS' : originSource === 'saved' ? 'SAVED STARTING POINT' : originSource === 'spoken' ? 'FROM VOICE REQUEST' : locationStatus === 'locating' || locationStatus === 'checking' ? 'DETECTING LOCATION' : 'STARTING LOCATION'}</span>
            <button
              type="button"
              onClick={() => detectCurrentLocation(true)}
              className="text-[11px] font-semibold text-[#007AFF] transition-colors hover:text-[#67E8F9]"
              aria-label="Add or change your starting location"
            >
              {locationStatus === 'locating' ? 'Locating…' : originSource === 'device' ? 'Refresh' : 'Use current location'}
            </button>
          </div>
          <button
            type="button"
            onClick={openLocationEditor}
            className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#38383A] bg-[#1C1C1E] px-3 py-[9px] text-left transition-colors hover:border-[#007AFF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007AFF]"
            aria-label={`Starting location: ${origin || 'Not detected'}. Tap to edit or detect your location.`}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true" className="flex-shrink-0 text-[#007AFF]">
              <path d="M20 10.2c0 5.1-8 11.3-8 11.3S4 15.3 4 10.2a8 8 0 1 1 16 0Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="12" cy="10" r="2.5" fill="currentColor" />
            </svg>
            <span className="max-w-[230px] truncate text-[12px] text-[#C7C7CC]">{origin.trim() || (locationStatus === 'locating' || locationStatus === 'checking' ? 'Detecting your location…' : 'Set your starting location')}</span>
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true" className="flex-shrink-0 text-[#8E8E93]">
              <path d="m9 18 6-6-6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <p className="mt-1 text-[9px] text-[#6B6B70]">{locationStatus === 'locating' ? 'Requesting device location…' : originSource === 'device' ? 'Detected by GPS on this device' : originSource === 'saved' ? 'Your saved starting point · GPS will not replace it automatically' : originSource === 'spoken' ? 'Set from your spoken journey' : origin.trim() ? 'Starting point entered manually' : 'Allow location access for a personalised starting point'}</p>
        </div>

        {/* Voice-first interaction. Cyan ripples contrast with the blue mic button. */}
        <div className="flex min-h-[210px] flex-1 flex-col items-center justify-center gap-4 py-5">
          <div className="relative flex h-[148px] w-[148px] items-center justify-center">
            <span className="voice-ripple voice-ripple-one absolute inset-0 rounded-full border border-[#67E8F9]" />
            <span className="voice-ripple voice-ripple-two absolute inset-[13px] rounded-full border border-[#67E8F9]" />
            <button
              onClick={handleMic}
              aria-label="Speak your journey"
              className="relative z-10 flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#007AFF] text-white shadow-[0_0_36px_rgba(0,122,255,0.18)] transition-transform active:scale-95"
            >
<MicIcon size={28} strokeWidth={1.8} />
            </button>
          </div>
          <p className="text-center text-[13px] text-[#8E8E93]">Speak your destination, time and budget</p>
        </div>
      </div>

      {/* Fixed language rail: only this row responds to horizontal swipe. */}
      <section className="voice-language-section flex-shrink-0 bg-black px-6 pt-3 pb-3" aria-label="Voice language selection">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold tracking-wide text-[#8E8E93]">VOICE LANGUAGE</span>
          <span className="flex-shrink-0 text-[10px] text-[#6B6B70]">Swipe to explore</span>
        </div>
        <div
          className="voice-language-scroll flex w-full flex-nowrap items-center gap-2 overflow-x-auto overscroll-x-contain pb-1 snap-x snap-mandatory"
          style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch', touchAction: 'pan-x', overscrollBehaviorX: 'contain' }}
          aria-label="Choose voice language"
        >
          {VOICE_LANGUAGES.map(item => (
            <button
              key={item.code}
              type="button"
              onClick={() => setLanguage(item.code)}
              aria-pressed={language === item.code}
              aria-label={`Use ${item.englishName} for voice input`}
              className={`voice-language-chip flex-shrink-0 snap-start whitespace-nowrap rounded-full border px-4 py-2 transition-colors ${
                language === item.code
                  ? 'border-[#007AFF] bg-[#007AFF] text-white'
                  : 'border-[#38383A] bg-[#111111] text-[#C7C7CC] hover:border-[#6B6B70]'
              }`}
            >
              <span lang={item.code.split('-')[0]} dir={item.code === 'ur-IN' ? 'rtl' : 'auto'}>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      {locationEditorOpen && (
        <div className="absolute inset-0 z-[60] flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setLocationEditorOpen(false); }}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="location-editor-title"
            className="w-full max-w-[420px] rounded-[22px] border border-[#38383A] bg-[#1C1C1E] p-4 shadow-[0_-18px_60px_rgba(0,0,0,.55)]"
          >
            <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-[#48484A]" />
            <div className="mb-1 flex items-center justify-between">
              <h2 id="location-editor-title" className="text-[17px] font-semibold text-white">Your starting location</h2>
              <button type="button" onClick={() => setLocationEditorOpen(false)} aria-label="Close location editor" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2C2C2E] text-[#C7C7CC]">×</button>
            </div>
            <p className="mb-4 text-[12px] leading-relaxed text-[#8E8E93]">VoiceTrip can detect your device location automatically. You can also enter a starting point manually.</p>
            <button type="button" onClick={() => detectCurrentLocation(true)} disabled={locationStatus === 'locating'} className="mb-4 flex w-full items-center justify-center gap-2 rounded-[12px] border border-[#007AFF]/60 bg-[#007AFF]/10 px-3 py-3 text-[13px] font-semibold text-[#67E8F9] disabled:opacity-50">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true"><path d="M12 2.8v2.1M12 19.1v2.1M21.2 12h-2.1M4.9 12H2.8M18.5 5.5l-1.5 1.5M7 17l-1.5 1.5M18.5 18.5 17 17M7 7 5.5 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/><circle cx="12" cy="12" r="5.2" stroke="currentColor" strokeWidth="1.6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>
              {locationStatus === 'locating' ? 'Detecting your location…' : 'Use my current location'}
            </button>
            {locationError && <p role="alert" className="mb-3 rounded-[10px] bg-[#FF453A]/10 px-3 py-2 text-[11px] leading-relaxed text-[#FF6961]">{locationError}</p>}
            <p className="mb-3 text-[10px] leading-relaxed text-[#6B6B70]">Device location requires browser permission and a secure connection (HTTPS or localhost).</p>
            <form onSubmit={saveLocation}>
              <label htmlFor="starting-location" className="mb-2 block text-[11px] font-medium text-[#A1A1AA]">Starting point</label>
              <input
                id="starting-location"
                autoFocus
                value={locationDraft}
                onChange={event => { setLocationDraft(event.target.value); setLocationError(''); }}
                placeholder="e.g. Koramangala, Bengaluru"
                className="w-full rounded-[12px] border border-[#48484A] bg-[#111111] px-3 py-3 text-[14px] text-white outline-none placeholder:text-[#6B6B70] focus:border-[#007AFF]"
              />
              {locationError && <p role="alert" className="mt-2 text-[11px] text-[#FF6961]">{locationError}</p>}
              {profile.homeLocation.trim() && profile.homeLocation.trim() !== origin.trim() && (
                <button
                  type="button"
                  onClick={() => { setLocationDraft(profile.homeLocation); setLocationError(''); }}
                  className="mt-3 text-[11px] font-medium text-[#67E8F9]"
                >
                  Use saved home location · {profile.homeLocation}
                </button>
              )}
              <p className="mt-3 text-[10px] leading-relaxed text-[#6B6B70]">Address lookup © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="text-[#8E8E93] underline">OpenStreetMap contributors</a>. Route recommendations still require live routing and public-transport data for the detected origin.</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setLocationEditorOpen(false)} className="rounded-[12px] border border-[#48484A] px-3 py-3 text-[13px] font-semibold text-[#C7C7CC]">Cancel</button>
                <button type="submit" className="rounded-[12px] bg-[#007AFF] px-3 py-3 text-[13px] font-semibold text-white active:scale-[0.99]">Save location</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
