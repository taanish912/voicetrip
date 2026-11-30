'use client';
import { useState } from 'react';
import { useTripStore } from '@/store/tripStore';
import MapView from '@/components/MapView';

export default function MapScreen() {
  const { setScreen, selectedJourney, journeys } = useTripStore();
  const [expanded, setExpanded] = useState(false);

  if (journeys.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-8 text-center">
        <div className="text-3xl mb-3">🗺️</div>
        <div className="text-[16px] font-semibold text-white mb-2">No journey to display</div>
        <p className="text-[13px] text-[#8E8E93] leading-relaxed">Choose a supported route before opening the map.</p>
        <button onClick={() => setScreen('listen')} className="mt-5 text-[13px] font-semibold text-[#007AFF]">Plan a journey</button>
      </div>
    );
  }

  const journey = selectedJourney();

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {/* Keep the complete schematic route in its own viewport above the details sheet. */}
      <section className="relative min-h-[280px] flex-[0_0_49%] overflow-hidden">
        <MapView journey={journey} />

      {/* Top overlay */}
      <div className="absolute inset-x-0 top-0 z-10 px-5 pt-5 pb-6"
        style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.28) 72%, transparent 100%)' }}>
        <div className="flex items-center gap-4">
          <button onClick={() => setScreen('routes')} className="shrink-0 text-[14px] font-medium text-[#007AFF]">
            ‹ Routes
          </button>
          <div className="inline-flex rounded-full border border-white/10 bg-black/45 px-3 py-1.5 text-[10px] font-medium tracking-wide text-[#C7C7CC]">
            SCHEMATIC ROUTE PREVIEW
          </div>
        </div>
        <div className="mt-3 text-[12px] font-medium text-white">Koramangala <span className="text-[#8E8E93]">→</span> Kempegowda Airport T2</div>
      </div>
      </section>

      {/* Details occupy a separate scrollable region; no map markers sit behind this panel. */}
      <section
        className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-t-[24px] border-t border-[#38383A] pb-6"
        style={{ background: 'rgba(28,28,30,0.98)', backdropFilter: 'blur(20px)', scrollbarWidth: 'none' }}
      >
        {/* Handle */}
        <button
          type="button"
          className="flex w-full justify-center pt-3 pb-4 cursor-pointer"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse route details' : 'Expand route details'}
        >
          <div className="w-9 h-1 rounded-full bg-[#55555A]"/>
        </button>

        <div className="px-6 pb-2">
          <div className="text-[15px] font-semibold text-white mb-4">{journey.name} · {journey.tagLabel}</div>

          {/* Stats row */}
          <div className="flex border border-[#38383A] rounded-[14px] overflow-hidden mb-4">
            {[
              { val: `₹${journey.fare}`, lbl: 'total fare' },
              { val: `${journey.durationMin}m`, lbl: 'journey' },
              { val: journey.arriveBy.replace(' AM','').replace(' PM',''), lbl: 'arrive by' },
            ].map((s, i) => (
              <div key={i} className={`flex-1 py-3 text-center ${i < 2 ? 'border-r border-[#38383A]' : ''}`}>
                <div className="text-[18px] font-bold text-white tracking-tight">{s.val}</div>
                <div className="text-[10px] text-[#8E8E93] mt-[2px]">{s.lbl}</div>
              </div>
            ))}
          </div>

          {/* Segment breakdown — expands on tap */}
          {expanded && (
            <div className="mb-4 flex flex-col divide-y divide-[#38383A]">
              {journey.segments.map((seg, i) => (
                <div key={i} className="flex items-center gap-3 py-[10px]">
                  <div className="w-7 h-7 rounded-[8px] bg-[#2C2C2E] flex items-center justify-center text-[13px] flex-shrink-0 text-[#007AFF]">
                    {seg.mode === 'auto' ? '🛺' : seg.mode === 'metro' ? '🚇' : seg.mode === 'cab' ? '🚗' : seg.mode === 'bus' ? '🚌' : seg.mode === 'bike' ? '🏍' : '🚶'}
                  </div>
                  <div className="flex-1">
                    <div className="text-[12px] font-medium text-white">{seg.name}</div>
                    <div className="text-[11px] text-[#8E8E93] mt-[1px]">{seg.detail}</div>
                  </div>
                  <div className="text-[13px] font-semibold text-white">
                    {seg.fare !== null ? `₹${seg.fare}` : '—'}
                  </div>
                </div>
              ))}
              <div className="flex justify-between pt-3">
                <span className="text-[13px] text-[#8E8E93]">Depart by</span>
                <span className="text-[13px] font-semibold text-[#007AFF]">{journey.departBy}</span>
              </div>
            </div>
          )}

          {!expanded && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="mb-3 w-full text-center text-[11px] text-[#8E8E93]"
            >
              View segment breakdown
            </button>
          )}

          <button
            onClick={() => setScreen('booking')}
            className="w-full bg-[#007AFF] text-white rounded-[14px] py-4 text-[15px] font-semibold active:bg-blue-700 transition-colors"
          >
            Review journey
          </button>
          <p className="mt-2 text-center text-[10px] leading-relaxed text-[#8E8E93]">
            Prototype estimates only. Booking availability and final provider prices are not connected.
          </p>
        </div>
      </section>
    </div>
  );
}
