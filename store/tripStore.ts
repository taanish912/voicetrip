'use client';
import { create } from 'zustand';
import { Journey, DEFAULT_JOURNEYS, sortJourneys } from '@/lib/journeys';
import { ParsedIntent } from '@/lib/intentParser';

export type Screen = 'home' | 'listen' | 'routes' | 'map' | 'booking' | 'history' | 'profile';

export interface TravellerProfile {
  name: string;
  homeLocation: string;
  workLocation: string;
  preferredLanguage: string;
  travelStyle: 'balanced' | 'budget' | 'fastest' | 'less_walking';
  maxWalkingMinutes: number;
  profilePicture?: string;
}

export type OriginSource = 'device' | 'saved' | 'spoken' | 'unset';

export interface OriginCoordinates {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  capturedAt: string;
}

export interface TravelLogEntry {
  id: string;
  destination: string;
  origin: string;
  journeyName: string;
  fare: number;
  durationMin: number;
  completedAt: string;
}
export type VoiceState = 'idle' | 'listening' | 'processing' | 'responding' | 'speaking' | 'error';
export type SortKey = 'best_value' | 'fastest' | 'cheapest' | 'least_walking';

interface TripState {
  // Navigation
  screen: Screen;
  setScreen: (s: Screen) => void;

  // Voice
  voiceState: VoiceState;
  setVoiceState: (s: VoiceState) => void;
  transcript: string;
  setTranscript: (t: string) => void;
  aiMessage: string;
  setAiMessage: (m: string) => void;
  language: string;
  setLanguage: (l: string) => void;
  micError: string | null;
  setMicError: (e: string | null) => void;

  // Journey intent
  intent: ParsedIntent | null;
  setIntent: (i: ParsedIntent | null) => void;
  origin: string;
  originSource: OriginSource;
  originCoordinates: OriginCoordinates | null;
  /** Saved origins persist; spoken origins apply to the current journey only. */
  setOrigin: (o: string, source?: 'saved' | 'spoken') => void;
  /** GPS can update the active origin but never silently deletes a saved preference. */
  setCurrentLocation: (label: string, coordinates: OriginCoordinates, explicitUserChoice?: boolean) => void;

  // Traveller profile
  profile: TravellerProfile;
  updateProfile: (patch: Partial<TravellerProfile>) => void;

  // Completed journeys only (not planned or unbooked routes)
  travelLog: TravelLogEntry[];
  setTravelLog: (entries: TravelLogEntry[]) => void;
  addTravelLogEntry: (entry: TravelLogEntry) => void;

  // Routes
  journeys: Journey[];
  setJourneys: (j: Journey[]) => void;
  sortKey: SortKey;
  setSortKey: (k: SortKey) => void;
  sortedJourneys: () => Journey[];

  // Selected journey — single source of truth for map + booking
  selectedJourneyId: string;
  selectedJourney: () => Journey;
  selectJourney: (id: string) => void;

  // Conversation history for context retention
  conversationTurns: { role: 'user' | 'assistant'; text: string }[];
  addTurn: (role: 'user' | 'assistant', text: string) => void;
  clearConversation: () => void;
}

export const useTripStore = create<TripState>((set, get) => ({
  screen: 'home',
  setScreen: (screen) => set({ screen }),

  voiceState: 'idle',
  setVoiceState: (voiceState) => set({ voiceState }),
  transcript: '',
  setTranscript: (transcript) => set({ transcript }),
  aiMessage: '',
  setAiMessage: (aiMessage) => set({ aiMessage }),
  language: 'en-IN',
  setLanguage: (language) => set(s => ({ language, profile: { ...s.profile, preferredLanguage: language } })),
  micError: null,
  setMicError: (micError) => set({ micError }),

  intent: null,
  setIntent: (intent) => set({ intent }),
  origin: '',
  originSource: 'unset',
  originCoordinates: null,
  setOrigin: (origin, source = 'saved') => {
    if (source === 'saved') {
      try {
        if (typeof window !== 'undefined') {
          // Keep the legacy string key for migration compatibility.
          window.localStorage.setItem('voicetrip-origin-v1', origin);
          window.localStorage.setItem('voicetrip-origin-v2', JSON.stringify({ label: origin, source: 'saved' }));
        }
      } catch { /* keep in-memory location */ }
    }
    set({ origin, originSource: source, originCoordinates: null });
  },
  setCurrentLocation: (label, coordinates, explicitUserChoice = false) => {
    // Automatic GPS fixes must never erase a saved origin. Only an explicit
    // tap on 'Use current location' replaces the saved starting-point choice.
    if (explicitUserChoice) {
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem('voicetrip-origin-v1');
          window.localStorage.removeItem('voicetrip-origin-v2');
        }
      } catch { /* keep in-memory location */ }
    }
    set({ origin: label, originSource: 'device', originCoordinates: coordinates });
  },

  profile: {
    name: '',
    homeLocation: '',
    workLocation: '',
    preferredLanguage: 'en-IN',
    travelStyle: 'balanced',
    maxWalkingMinutes: 10,
    profilePicture: '',
  },
  updateProfile: (patch) => set(s => ({ profile: { ...s.profile, ...patch } })),

  travelLog: [],
  setTravelLog: (travelLog) => set({ travelLog }),
  addTravelLogEntry: (entry) => set(s => {
    const travelLog = [entry, ...s.travelLog.filter(item => item.id !== entry.id)];
    if (typeof window !== 'undefined') {
      try { window.localStorage.setItem('voicetrip-history-v1', JSON.stringify(travelLog)); } catch { /* keep in-memory history */ }
    }
    return { travelLog };
  }),

  journeys: DEFAULT_JOURNEYS,
  setJourneys: (journeys) => set({ journeys }),
  sortKey: 'best_value',
  setSortKey: (sortKey) => set({ sortKey }),
  sortedJourneys: () => sortJourneys(get().journeys, get().sortKey),

  selectedJourneyId: 'multimodal',
  selectedJourney: () => {
    const { journeys, selectedJourneyId } = get();
    return journeys.find(j => j.id === selectedJourneyId) ?? journeys[0] ?? DEFAULT_JOURNEYS[0];
  },
  selectJourney: (id) => set({ selectedJourneyId: id }),

  conversationTurns: [],
  addTurn: (role, text) =>
    set(s => ({ conversationTurns: [...s.conversationTurns, { role, text }] })),
  clearConversation: () => set({
    conversationTurns: [],
    transcript: '',
    aiMessage: '',
    intent: null,
    journeys: DEFAULT_JOURNEYS,
    sortKey: 'best_value',
    selectedJourneyId: 'multimodal',
    micError: null,
    voiceState: 'idle',
  }),
}));
