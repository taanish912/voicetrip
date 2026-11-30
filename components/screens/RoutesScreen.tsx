'use client';
import { useTripStore, SortKey } from '@/store/tripStore';
import RouteCard from '@/components/RouteCard';
import MicIcon from '@/components/MicIcon';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'best_value',    label: 'Best value' },
  { key: 'fastest',       label: 'Fastest' },
  { key: 'cheapest',      label: 'Cheapest' },
  { key: 'least_walking', label: 'Least walking' },
];

export default function RoutesScreen() {
  const { setScreen, sortKey, setSortKey, sortedJourneys, intent } = useTripStore();
  const journeys = sortedJourneys();
  const unsupportedDemoCorridor = Boolean(intent) && (
    !/koramangala/i.test(intent?.origin ?? '') ||
    !/kempegowda|airport|\bkia\b/i.test(intent?.destination ?? '')
  );

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center px-6 pt-4 pb-0 flex-shrink-0">
        <button onClick={() => setScreen('home')} className="justify-self-start text-[14px] font-medium text-[#007AFF]">
          ‹ Back
        </button>
        <span className="text-[15px] font-semibold text-white">9:41</span>
        <span aria-hidden="true" className="h-9 w-9 justify-self-end" />
      </div>

      {/* Header */}
      <div className="px-6 pt-3 pb-3 border-b border-[#38383A] flex-shrink-0">
        <div className="text-[17px] font-bold text-white tracking-tight">
          {intent?.destination
            ? `To ${intent.destination.split(',')[0]}`
            : 'To Airport · arrive by 8:00'}
        </div>
        <div className="text-[12px] text-[#8E8E93] mt-[3px]">
          {journeys.length} option{journeys.length !== 1 ? 's' : ''}
          {intent?.arrivalDay ? ` · ${intent.arrivalDay === 'day_after_tomorrow' ? 'Day after tomorrow' : intent.arrivalDay === 'tomorrow' ? 'Tomorrow' : 'Today'}` : ''}
          {intent?.arrivalDeadline ? ` · Arrive by ${(() => { const [h, m] = intent.arrivalDeadline!.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; })()}` : ''}
          {intent?.budget !== null && intent?.budget !== undefined ? ` · Budget ₹${intent.budget}` : ''}
        </div>
        <div className="text-[10px] text-[#8E8E93] mt-1">Prototype estimates · live provider prices and schedules are not connected</div>
      </div>

      {/* Sort controls and voice action share a fixed toolbar, never covering route cards. */}
      <div className="flex flex-shrink-0 items-center gap-2 px-6 pt-3 pb-1">
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto scrollbar-none">
          {SORTS.map(s => (
            <button
              key={s.key}
              onClick={() => setSortKey(s.key)}
              className={`px-3 py-[5px] rounded-[14px] text-[12px] font-medium border whitespace-nowrap flex-shrink-0 transition-all ${
                sortKey === s.key
                  ? 'bg-[#007AFF] border-[#007AFF] text-white'
                  : 'border-[#38383A] text-[#8E8E93]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setScreen('listen')}
          aria-label="Speak a new journey request"
          title="Speak a new journey request"
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#007AFF] text-white shadow-md shadow-blue-500/25 transition-transform active:scale-90"
        >
          <MicIcon size={19} />
        </button>
      </div>

      {/* Route list */}
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-2 pb-6 flex flex-col gap-[10px]" style={{ scrollbarWidth: 'none' }}>
        {journeys.map(j => (
          <RouteCard key={j.id} journey={j} />
        ))}
        {journeys.length === 0 && (
          <div className="text-center py-16 text-[#8E8E93]">
            <div className="text-[32px] mb-3">🗺️</div>
            <div className="text-[15px] font-medium text-white mb-1">No routes found</div>
            <div className="text-[13px] leading-relaxed">{unsupportedDemoCorridor
              ? 'Your detected starting location is being used, but live routing and public-transport data are not connected yet. This build only has illustrative estimates for the Koramangala → Kempegowda Airport demo corridor, so it will not reuse them for your location.'
              : 'Try increasing your budget or changing your transport preference.'}</div>
            <button onClick={() => setScreen('listen')} className="mt-4 text-[#007AFF] text-[13px] font-medium">
              Search again
            </button>
          </div>
        )}
      </div>

    </div>
  );
}
