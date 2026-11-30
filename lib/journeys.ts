// ── SHARED JOURNEY DATA MODEL ──────────────────────────────────────────────
// All times calculated consistently: arriveBy = departBy + duration (minutes)
// Base scenario: origin Koramangala → KIA Airport, arrival deadline 08:00 IST

export type TransportMode = 'auto' | 'metro' | 'cab' | 'bus' | 'bike' | 'walk';

export interface Segment {
  mode: TransportMode;
  icon: string;
  name: string;
  detail: string;
  durationMin: number;
  fare: number | null; // null = free/walk
}

export interface Journey {
  id: string;
  name: string;
  provider: string;
  tag: 'best_value' | 'fastest' | 'budget' | 'least_walking';
  tagLabel: string;
  fare: number;
  durationMin: number;
  walkMin: number;
  transfers: number;
  departBy: string; // "HH:MM AM/PM"
  arriveBy: string;
  segments: Segment[];
  segmentTrack: { pct: number; color: string }[];
  disclaimer: string;
  ctaLabel: string;
  confirmSub: string;
  dataSource: 'estimated' | 'simulated';
}

// ── TIME HELPER ──────────────────────────────────────────────────────────────
function minutesBefore(timeStr: string, minutes: number): string {
  // timeStr: "8:00 AM"
  const [timePart, ampm] = timeStr.split(' ');
  let [h, m] = timePart.split(':').map(Number);
  if (ampm === 'PM' && h !== 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  const totalMins = h * 60 + m - minutes;
  const nh = Math.floor(((totalMins % 1440) + 1440) % 1440 / 60);
  const nm = ((totalMins % 1440) + 1440) % 1440 % 60;
  const period = nh >= 12 ? 'PM' : 'AM';
  const displayH = nh % 12 === 0 ? 12 : nh % 12;
  return `${displayH}:${nm.toString().padStart(2, '0')} ${period}`;
}

const ARRIVAL = '8:00 AM';

// ── BENGALURU DEMO DATASET ───────────────────────────────────────────────────
export const JOURNEYS: Record<string, Journey> = {
  multimodal: {
    id: 'multimodal',
    name: 'Auto + Metro',
    provider: 'Auto-rickshaw → Namma Metro (Purple Line)',
    tag: 'best_value',
    tagLabel: 'Best value',
    fare: 180,
    durationMin: 72, // 14 auto + 52 metro + 6 walk = 72
    walkMin: 6,
    transfers: 2,
    departBy: minutesBefore(ARRIVAL, 72),
    arriveBy: ARRIVAL,
    segments: [
      { mode: 'auto',  icon: 'motorbike', name: 'Auto-rickshaw',  detail: 'Koramangala → Jaya Nagar Metro Stn', durationMin: 14, fare: 80 },
      { mode: 'metro', icon: 'train',     name: 'Namma Metro',    detail: 'Jaya Nagar → KIA Terminal 1',        durationMin: 52, fare: 100 },
      { mode: 'walk',  icon: 'man',       name: 'Walk',           detail: 'Metro exit → Terminal 2 · 500 m',    durationMin: 6,  fare: null },
    ],
    segmentTrack: [
      { pct: 20, color: '#007AFF' },
      { pct: 72, color: '#5856D6' },
      { pct: 8,  color: 'rgba(255,255,255,0.2)' },
    ],
    disclaimer: 'Auto fare is a Bengaluru metered estimate (₹30 base + ₹15/km). Metro fare is based on Namma Metro distance pricing. Book each segment separately.',
    ctaLabel: 'View Metro schedule',
    confirmSub: 'Auto + Metro · 3 segments',
    dataSource: 'estimated',
  },

  uber: {
    id: 'uber',
    name: 'Uber Cab',
    provider: 'Uber · UberGo direct',
    tag: 'fastest',
    tagLabel: 'Fastest',
    fare: 620,
    durationMin: 36,
    walkMin: 2,
    transfers: 0,
    departBy: minutesBefore(ARRIVAL, 36),
    arriveBy: ARRIVAL,
    segments: [
      { mode: 'walk', icon: 'man',  name: 'Walk to pickup', detail: 'To Uber pickup point · ~2 min',           durationMin: 2,  fare: null },
      { mode: 'cab',  icon: 'car',  name: 'Uber',           detail: 'Koramangala → KIA Airport T2 · direct',   durationMin: 34, fare: 620 },
    ],
    segmentTrack: [
      { pct: 5,  color: 'rgba(255,255,255,0.2)' },
      { pct: 95, color: '#8E8E93' },
    ],
    disclaimer: 'Fare is Uber\'s surge-free estimate based on UberGo category. Actual fare may vary with surge pricing. Tapping "Book via Uber" opens the Uber app — no booking is made here.',
    ctaLabel: 'Book via Uber',
    confirmSub: 'Uber cab · Direct, no transfers',
    dataSource: 'simulated',
  },

  bus: {
    id: 'bus',
    name: 'BMTC Bus',
    provider: 'BMTC Route 500K + 500CD',
    tag: 'budget',
    tagLabel: 'Budget',
    fare: 60,
    durationMin: 97, // 10 walk + 55 bus1 + 5 wait + 20 bus2 + 7 walk = 97
    walkMin: 17,
    transfers: 1,
    departBy: minutesBefore(ARRIVAL, 97),
    arriveBy: ARRIVAL,
    segments: [
      { mode: 'walk', icon: 'man',  name: 'Walk to bus stop', detail: 'To 80 Feet Rd Bus Stop · ~10 min',       durationMin: 10, fare: null },
      { mode: 'bus',  icon: 'bus',  name: 'BMTC 500K',        detail: '80 Feet Rd → Shivajinagar · 55 min',     durationMin: 55, fare: 35 },
      { mode: 'bus',  icon: 'bus',  name: 'BMTC 500CD',       detail: 'Shivajinagar → KIA Airport · 20 min',    durationMin: 20, fare: 25 },
      { mode: 'walk', icon: 'man',  name: 'Walk to terminal', detail: 'Bus stop → Terminal 2 · ~7 min',          durationMin: 7,  fare: null },
    ],
    segmentTrack: [
      { pct: 10, color: 'rgba(255,255,255,0.2)' },
      { pct: 60, color: '#67E8F9' },
      { pct: 23, color: '#4FC3F7' },
      { pct: 7,  color: 'rgba(255,255,255,0.2)' },
    ],
    disclaimer: 'BMTC fares are fixed government-set rates. Bus schedules may vary. Buy tickets on board or via BMTC mobile app.',
    ctaLabel: 'View BMTC schedule',
    confirmSub: 'BMTC Bus · 2 bus segments, 1 transfer',
    dataSource: 'estimated',
  },

  bike: {
    id: 'bike',
    name: 'Rapido Bike',
    provider: 'Rapido · Bike taxi direct',
    tag: 'least_walking',
    tagLabel: 'Least walking',
    fare: 310,
    durationMin: 44,
    walkMin: 1,
    transfers: 0,
    departBy: minutesBefore(ARRIVAL, 44),
    arriveBy: ARRIVAL,
    segments: [
      { mode: 'bike', icon: 'motorbike', name: 'Rapido Bike', detail: 'Koramangala → KIA Airport T2 · direct', durationMin: 43, fare: 310 },
      { mode: 'walk', icon: 'man',       name: 'Walk',        detail: 'Drop-off → Terminal entrance · ~1 min', durationMin: 1,  fare: null },
    ],
    segmentTrack: [
      { pct: 97, color: '#FF9500' },
      { pct: 3,  color: 'rgba(255,255,255,0.2)' },
    ],
    disclaimer: 'Fare is Rapido\'s estimate. Actual fare may vary with surge pricing. Note: luggage may be limited on bike taxis. Opens Rapido app — no booking made here.',
    ctaLabel: 'Book via Rapido',
    confirmSub: 'Rapido Bike · Direct, no transfers',
    dataSource: 'simulated',
  },
};

// Sort functions — deterministic, not AI-invented
export function sortJourneys(journeys: Journey[], sortKey: string): Journey[] {
  const arr = [...journeys];
  switch (sortKey) {
    case 'fastest':      return arr.sort((a, b) => a.durationMin - b.durationMin);
    case 'cheapest':     return arr.sort((a, b) => a.fare - b.fare);
    case 'least_walking': return arr.sort((a, b) => a.walkMin - b.walkMin);
    case 'best_value':
    default: {
      // The pilot's balanced recommendation is intentionally curated rather
      // than presented as a live or learned optimisation score. Auto + Metro
      // is the default trade-off; lower-cost and direct options remain visible.
      const balancedOrder: Record<string, number> = {
        multimodal: 0,
        bus: 1,
        bike: 2,
        uber: 3,
      };
      return arr.sort((a, b) =>
        (balancedOrder[a.id] ?? Number.MAX_SAFE_INTEGER) -
        (balancedOrder[b.id] ?? Number.MAX_SAFE_INTEGER)
      );
    }
  }
}


/** Return a display copy of a journey adjusted to the requested arrival time. */
export function withArrivalDeadline(journey: Journey, deadline: string | null): Journey {
  if (!deadline || !/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(deadline)) return journey;
  const [hours, minutes] = deadline.split(':').map(Number);
  const arrivalTotal = hours * 60 + minutes;
  const departureTotal = (arrivalTotal - journey.durationMin + 1440) % 1440;
  const format = (total: number) => {
    const hour24 = Math.floor(total / 60);
    const minute = total % 60;
    const period = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 % 12 || 12;
    return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
  };
  return { ...journey, arriveBy: format(arrivalTotal), departBy: format(departureTotal) };
}

export const DEFAULT_JOURNEYS = Object.values(JOURNEYS);
