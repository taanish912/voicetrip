'use client';
import { useEffect } from 'react';
import { useTripStore } from '@/store/tripStore';
import type { TravelLogEntry } from '@/store/tripStore';

export default function HistoryScreen() {
  const { travelLog, setTravelLog, setScreen } = useTripStore();

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('voicetrip-history-v1');
      if (raw) {
        const entries = JSON.parse(raw) as TravelLogEntry[];
        if (Array.isArray(entries)) setTravelLog(entries);
      }
    } catch {
      // Ignore malformed local history and retain the empty state.
    }
  // Read saved travel logs once, after hydration.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-shrink-0 items-center justify-between px-6 pt-4 pb-4">
        <button onClick={() => setScreen('home')} className="text-[14px] font-medium text-[#007AFF]">‹ Home</button>
        <h1 className="text-[17px] font-bold text-white">Travel history</h1>
        <span className="w-10" />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-28" style={{ scrollbarWidth: 'none' }}>
        <div className="mb-5">
          <div className="text-[24px] font-bold tracking-tight text-white">Your journeys</div>
          <p className="mt-1 text-[12px] text-[#8E8E93]">Completed trips and your travel spend.</p>
        </div>
        {travelLog.length === 0 ? (
          <div className="flex min-h-[55%] flex-col items-center justify-center rounded-[18px] border border-[#38383A] bg-[#111111] px-6 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#1C1C1E] text-[#8E8E93]">
              <svg viewBox="0 0 24 24" width="30" height="30" fill="none" aria-hidden="true"><path d="M3.5 5.1c2.7-.9 5.2-.5 8.5 1.6v13c-3.3-2.1-5.8-2.5-8.5-1.6zM20.5 5.1c-2.7-.9-5.2-.5-8.5 1.6v13c3.3-2.1 5.8-2.5 8.5-1.6z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/><path d="m14.3 11.8 1.6 1.6 3-3.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <h2 className="text-[16px] font-semibold text-white">No completed journeys yet</h2>
            <p className="mt-2 max-w-[230px] text-[12px] leading-relaxed text-[#8E8E93]">Once you complete a trip, it will appear here with its route and fare details.</p>
            <button onClick={() => setScreen('listen')} className="mt-5 rounded-full bg-[#007AFF] px-5 py-2.5 text-[13px] font-semibold text-white">Plan a journey</button>
          </div>
        ) : (
          <div className="space-y-3">
            {travelLog.map(item => (
              <article key={item.id} className="rounded-[16px] border border-[#38383A] bg-[#1C1C1E] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><div className="text-[14px] font-semibold text-white">{item.destination}</div><div className="mt-1 text-[11px] text-[#8E8E93]">From {item.origin}</div></div>
                  <div className="text-[14px] font-bold text-[#007AFF]">₹{item.fare}</div>
                </div>
                <div className="mt-3 flex justify-between text-[11px] text-[#8E8E93]"><span>{item.journeyName} · {item.durationMin} min</span><time>{new Date(item.completedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</time></div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
