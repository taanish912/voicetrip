'use client';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useTripStore } from '@/store/tripStore';
import type { TravellerProfile } from '@/store/tripStore';
import { VOICE_LANGUAGES } from '@/lib/languages';

const PROFILE_KEY = 'voicetrip-profile-v1';

export default function ProfileScreen() {
  const { setScreen, profile, updateProfile, setLanguage, setOrigin } = useTripStore();
  const [saved, setSaved] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PROFILE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<TravellerProfile>;
        updateProfile(parsed);
        if (parsed.preferredLanguage) setLanguage(parsed.preferredLanguage);
        if (parsed.homeLocation) setOrigin(parsed.homeLocation, 'saved');
      }
    } catch {
      // Ignore malformed local profile data and keep safe defaults.
    }
  // Load the optional local profile once after hydration.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function saveProfile() {
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      if (profile.homeLocation.trim()) setOrigin(profile.homeLocation.trim(), 'saved');
      setLanguage(profile.preferredLanguage);
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  function update<K extends keyof TravellerProfile>(key: K, value: TravellerProfile[K]) {
    updateProfile({ [key]: value } as Pick<TravellerProfile, K>);
    setSaved(false);
  }

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    setSaved(false);

    if (!file.type.startsWith('image/')) {
      setPhotoError('Choose an image file such as JPG, PNG or WebP.');
      event.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setPhotoError('Choose an image smaller than 10 MB.');
      event.target.value = '';
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = objectUrl;
      await image.decode();

      // Resize before storing so the profile photo fits comfortably in localStorage.
      const maxDimension = 512;
      const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image processing is unavailable in this browser.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      update('profilePicture', dataUrl);
    } catch {
      setPhotoError('We could not read that image. Try another photo.');
    } finally {
      URL.revokeObjectURL(objectUrl);
      event.target.value = '';
    }
  }

  function removePhoto() {
    update('profilePicture', '');
    setPhotoError('');
  }

  const fieldClass = 'w-full rounded-[12px] border border-[#38383A] bg-[#1C1C1E] px-3 py-3 text-[14px] text-white outline-none focus:border-[#007AFF] placeholder:text-[#6B6B70]';
  const labelClass = 'mb-2 block text-[12px] font-medium text-[#A1A1AA]';

  return (
    <div className="flex h-full min-h-0 flex-col bg-black">
      <div className="flex flex-shrink-0 items-center justify-between px-6 pt-4 pb-4">
        <button onClick={() => setScreen('home')} className="text-[14px] font-medium text-[#007AFF]">‹ Home</button>
        <div className="text-[16px] font-bold tracking-tight">Your profile</div>
        <button onClick={saveProfile} className="text-[13px] font-semibold text-[#007AFF]">Save</button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-28" style={{ scrollbarWidth: 'none' }}>
        <div className="mb-6 flex flex-col items-center pt-2 text-center">
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="group relative flex h-[104px] w-[104px] items-center justify-center overflow-hidden rounded-full border border-[#007AFF]/40 bg-[#1C1C1E] text-[#007AFF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#007AFF]"
            aria-label={profile.profilePicture ? 'Change profile photo' : 'Add profile photo'}
          >
            {profile.profilePicture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.profilePicture} alt="Your profile" className="h-full w-full object-cover" />
            ) : (
              <svg viewBox="0 0 24 24" width="42" height="42" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.7"/><path d="M4.8 20c.6-3.5 3.1-5.5 7.2-5.5s6.6 2 7.2 5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
            )}
            <span className="absolute inset-x-0 bottom-0 bg-black/65 py-1 text-[10px] font-semibold text-white">{profile.profilePicture ? 'Change' : 'Add photo'}</span>
          </button>
          <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} aria-label="Choose a profile photo" />
          <div className="mt-3 text-[20px] font-bold text-white">{profile.name.trim() || 'Your profile'}</div>
          <div className="mt-1 text-[12px] text-[#8E8E93]">Personalise your travel experience</div>
          {profile.profilePicture && <button type="button" onClick={removePhoto} className="mt-2 text-[12px] font-medium text-[#8E8E93] hover:text-white">Remove photo</button>}
          {photoError && <p role="alert" className="mt-2 text-[12px] text-[#FF6961]">{photoError}</p>}
        </div>

        <section className="mb-5">
          <h2 className="mb-3 text-[13px] font-semibold text-white">Personal details</h2>
          <div className="space-y-4 rounded-[16px] border border-[#38383A] bg-[#111111] p-4">
            <label className="block"><span className={labelClass}>Name</span><input className={fieldClass} value={profile.name} onChange={e => update('name', e.target.value)} placeholder="Enter your name" autoComplete="name" /></label>
            <label className="block"><span className={labelClass}>Home location</span><input className={fieldClass} value={profile.homeLocation} onChange={e => update('homeLocation', e.target.value)} placeholder="e.g. Koramangala, Bengaluru" /></label>
            <label className="block"><span className={labelClass}>Work / study location <span className="text-[#6B6B70]">(optional)</span></span><input className={fieldClass} value={profile.workLocation} onChange={e => update('workLocation', e.target.value)} placeholder="Add a frequent destination" /></label>
          </div>
        </section>

        <section className="mb-5">
          <h2 className="mb-3 text-[13px] font-semibold text-white">Travel preferences</h2>
          <div className="space-y-4 rounded-[16px] border border-[#38383A] bg-[#111111] p-4">
            <label className="block"><span className={labelClass}>Preferred language</span><select className={fieldClass} value={profile.preferredLanguage} onChange={e => { update('preferredLanguage', e.target.value); setLanguage(e.target.value); }}>{VOICE_LANGUAGES.map(item => <option key={item.code} value={item.code}>{item.englishName} · {item.label}</option>)}</select></label>
            <label className="block"><span className={labelClass}>Travel priority</span><select className={fieldClass} value={profile.travelStyle} onChange={e => update('travelStyle', e.target.value as TravellerProfile['travelStyle'])}><option value="balanced">Balanced</option><option value="budget">Lowest cost</option><option value="fastest">Fastest arrival</option><option value="less_walking">Less walking</option></select></label>
            <label className="block"><span className={labelClass}>Preferred maximum walking time</span><select className={fieldClass} value={profile.maxWalkingMinutes} onChange={e => update('maxWalkingMinutes', Number(e.target.value))}><option value={5}>5 minutes</option><option value={10}>10 minutes</option><option value={15}>15 minutes</option><option value={20}>20 minutes</option><option value={30}>30 minutes</option></select></label>
          </div>
        </section>

        <div className="rounded-[12px] border border-[#38383A] bg-[#1C1C1E] px-3 py-3 text-[11px] leading-relaxed text-[#8E8E93]">
          Profile details are stored locally on this device for this prototype. No account, cloud sync or personal-data backend is connected.
        </div>
        {saved && <div role="status" className="mt-3 text-center text-[12px] font-medium text-[#67E8F9]">Profile saved on this device.</div>}
        <button onClick={saveProfile} className="mt-4 w-full rounded-[14px] bg-[#007AFF] py-3.5 text-[14px] font-semibold text-white active:scale-[0.99]">Save preferences</button>
      </div>
    </div>
  );
}
