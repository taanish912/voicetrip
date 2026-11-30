'use client';
import { Journey } from '@/lib/journeys';
import { useTripStore } from '@/store/tripStore';

interface Props { journey: Journey; }

const TAG_STYLES: Record<string, string> = {
  best_value: 'bg-blue-500/20 text-blue-400',
  fastest: 'bg-cyan-400/15 text-cyan-300',
  budget: 'bg-zinc-700/50 text-zinc-400',
  least_walking: 'bg-cyan-400/15 text-cyan-300',
};

const FARE_COLOR: Record<string, string> = {
  multimodal: 'text-white',
  uber: 'text-zinc-500',
  bus: 'text-cyan-300',
  bike: 'text-zinc-500',
};

export default function RouteCard({ journey }: Props) {
  const { selectedJourneyId, selectJourney, setScreen } = useTripStore();
  const isSelected = selectedJourneyId === journey.id;

  function handleSelect() {
    selectJourney(journey.id);
    setScreen('map');
  }

  return (
    <button
      onClick={handleSelect}
      className={`w-full text-left rounded-2xl p-4 transition-all duration-150 active:scale-[.98] ${
        isSelected
          ? 'border-[1.5px] border-blue-500 bg-blue-500/[0.06]'
          : 'border border-[#38383A] bg-[#1C1C1E] active:bg-[#2C2C2E]'
      }`}
    >
      {/* Header row */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1 mr-3">
          <span className={`inline-block px-2 py-[3px] rounded-md text-[10px] font-semibold mb-[6px] ${TAG_STYLES[journey.tag]}`}>
            {journey.tagLabel}
          </span>
          <div className="text-[14px] font-semibold text-white leading-tight">{journey.name}</div>
          <div className="text-[11px] text-[#8E8E93] mt-[2px] leading-tight">{journey.provider}</div>
        </div>
        <div className="text-right flex-shrink-0">
          <div className={`text-[26px] font-bold leading-none tracking-tight ${FARE_COLOR[journey.id] ?? 'text-white'}`}>
            ₹{journey.fare}
          </div>
          <div className="text-[10px] text-[#8E8E93] mt-[2px]">est. total</div>
        </div>
      </div>

      {/* Segment track */}
      <div className="flex gap-[2px] h-[5px] rounded-full overflow-hidden mb-3">
        {journey.segmentTrack.map((seg, i) => (
          <div key={i} style={{ width: `${seg.pct}%`, background: seg.color }} className="rounded-full" />
        ))}
      </div>

      {/* Meta row */}
      <div className="flex gap-3 flex-wrap">
        <MetaItem icon="⏱" label={`${journey.durationMin} min`} />
        <MetaItem icon="🚶" label={`${journey.walkMin} min walk`} />
        {journey.transfers > 0 && <MetaItem icon="⇄" label={`${journey.transfers} transfer${journey.transfers > 1 ? 's' : ''}`} />}
      </div>
    </button>
  );
}

function MetaItem({ icon, label }: { icon: string; label: string }) {
  return (
    <span className="flex items-center gap-[4px] text-[11px] text-[#8E8E93]">
      <span>{icon}</span>{label}
    </span>
  );
}
