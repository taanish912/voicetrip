'use client';
import Image from 'next/image';
import { useTripStore } from '@/store/tripStore';

export default function BookingScreen() {
  const { setScreen, selectedJourney, intent, journeys, addTravelLogEntry } = useTripStore();

  if (journeys.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-8 text-center">
        <div className="text-[16px] font-semibold text-white mb-2">No saved journey yet</div>
        <p className="text-[13px] text-[#8E8E93] leading-relaxed">Plan a supported journey before viewing its summary.</p>
        <button onClick={() => setScreen('listen')} className="mt-5 text-[13px] font-semibold text-[#007AFF]">Plan a journey</button>
      </div>
    );
  }

  const journey = selectedJourney();

  // Validate fare sum
  const fareSegs = journey.segments.filter(s => s.fare !== null);
  const sumFares = fareSegs.reduce((acc, s) => acc + (s.fare ?? 0), 0);
  const fareConsistent = sumFares === journey.fare;

  const MODE_EMOJI: Record<string, string> = {
    auto: '🛺', metro: '🚇', cab: '🚗', bus: '🚌', bike: '🏍', walk: '🚶',
  };

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="flex justify-between items-center px-6 pt-4 pb-0 flex-shrink-0">
        <button onClick={() => setScreen('map')} className="text-[14px] font-medium text-[#007AFF]">‹ Map</button>
        <Image src="/brand/voicetrip-wordmark.png" alt="VoiceTrip" width={629} height={157} className="h-[25px] w-auto object-contain" />
        <button onClick={() => setScreen('map')} className="text-[13px] text-[#8E8E93]">Close</button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-6 pb-6" style={{ scrollbarWidth: 'none' }}>
        {/* Confirm header */}
        <div className="text-center mt-5 mb-6">
          <div className="w-[60px] h-[60px] rounded-full bg-[#007AFF]/12 border border-[#007AFF]/30 flex items-center justify-center mx-auto text-[24px] text-[#007AFF] mb-4">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true"><path d="M5 4.5h14v15H5zM8 8h8M8 11.5h8M8 15h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
          <div className="text-[22px] font-bold text-white tracking-tight">Review your journey</div>
          <div className="text-[13px] text-[#8E8E93] mt-1">{journey.confirmSub}</div>
          <div className="inline-block mt-2 px-3 py-[3px] rounded-[6px] bg-[#2C2C2E] border border-[#38383A] text-[11px] text-[#8E8E93]">
            Journey preview · no booking or payment
          </div>
        </div>

        {/* Breakdown table */}
        <div className="bg-[#1C1C1E] rounded-[16px] border border-[#38383A] overflow-hidden mb-4">
          <Row label="From" value={intent?.origin?.split(",")[0] ?? "Koramangala"} />
          <Row label="To" value={intent?.destination?.includes("Kempegowda") ? "Kempegowda Airport T2" : intent?.destination ?? "Kempegowda Airport T2"} />
          <Row label="Arrive by" value={`${intent?.arrivalDay ? `${intent.arrivalDay === 'day_after_tomorrow' ? 'Day after tomorrow' : intent.arrivalDay === 'tomorrow' ? 'Tomorrow' : 'Today'} · ` : ''}${journey.arriveBy}`} blue />
          <Row label="Depart by" value={journey.departBy} blue />

          {/* Fare-bearing segments */}
          {journey.segments.filter(s => s.fare !== null).map((seg, i) => (
            <Row key={i}
              label={`${MODE_EMOJI[seg.mode] ?? ''} ${seg.name}`}
              value={`₹${seg.fare}`}
            />
          ))}

          {/* Total */}
          <div className="flex justify-between items-center px-4 py-3 bg-[#007AFF]/06">
            <span className="text-[13px] font-semibold text-white">Total</span>
            <span className="text-[16px] font-bold text-[#007AFF]">₹{journey.fare}</span>
          </div>
        </div>

        {/* Consistency validation badge */}
        {!fareConsistent && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-[12px] px-4 py-3 mb-4">
            <div className="text-[11px] text-yellow-400">
              Note: Segment total (₹{sumFares}) differs from journey total (₹{journey.fare}) due to estimated rounding.
            </div>
          </div>
        )}

        {/* Disclaimer */}
        <div className="text-[11px] text-[#8E8E93] text-center mb-5 leading-relaxed px-2">
          {journey.disclaimer}
        </div>

        {/* CTAs */}
        <div className="rounded-[12px] border border-[#38383A] bg-[#1C1C1E] px-4 py-3 mb-4">
          <div className="text-[12px] font-semibold text-white">Provider checkout is not connected yet</div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#8E8E93]">This is a journey and fare preview. VoiceTrip has not reserved transport or collected payment.</p>
        </div>

        <div className="flex flex-col gap-2 mt-auto">
          <button
            onClick={() => setScreen('map')}
            className="w-full bg-[#007AFF] text-white rounded-[14px] py-4 text-[15px] font-semibold active:bg-blue-700 transition-colors"
          >
            Back to map
          </button>
          <button
            onClick={() => setScreen('listen')}
            className="w-full bg-transparent border border-[#38383A] text-white rounded-[14px] py-[14px] text-[14px] font-medium active:bg-[#1C1C1E] transition-colors"
          >
            Modify journey
          </button>
          <div className="pt-3">
            <p className="mb-2 text-center text-[10px] leading-relaxed text-[#8E8E93]">After you complete this trip, you can add it to your local travel log. This does not confirm a booking.</p>
            <button
              onClick={() => {
                addTravelLogEntry({
                  id: `${journey.id}-${Date.now()}`,
                  destination: intent?.destination ?? 'Kempegowda International Airport',
                  origin: intent?.origin ?? 'Koramangala, Bengaluru',
                  journeyName: journey.name,
                  fare: journey.fare,
                  durationMin: journey.durationMin,
                  completedAt: new Date().toISOString(),
                });
                setScreen('history');
              }}
              className="w-full rounded-[14px] border border-[#38383A] px-4 py-3 text-[13px] font-semibold text-[#8E8E93] transition-colors hover:bg-[#242426] hover:text-white"
            >
              Mark trip as completed · Save to History
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, blue }: { label: string; value: string; blue?: boolean }) {
  return (
    <div className="flex justify-between items-center px-4 py-3 border-b border-[#38383A]">
      <span className="text-[13px] text-[#8E8E93]">{label}</span>
      <span className={`text-[13px] font-medium ${blue ? 'text-[#007AFF]' : 'text-white'}`}>{value}</span>
    </div>
  );
}
