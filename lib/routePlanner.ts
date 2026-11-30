import type { ParsedIntent } from './intentParser';
import { DEFAULT_JOURNEYS, sortJourneys, withArrivalDeadline, type Journey } from './journeys';

export type RecommendationSort = Exclude<ParsedIntent['priority'], null>;

export interface RecommendationResult {
  journeys: Journey[];
  sortKey: RecommendationSort;
}

/**
 * Apply the active journey constraints and conversational comparison to the
 * local Bengaluru prototype dataset. This intentionally does not claim live
 * provider availability or live fares.
 */
export function buildRecommendations(
  intent: ParsedIntent,
  selectedJourneyId: string | null | undefined,
): RecommendationResult {
  const sortKey: RecommendationSort = intent.priority ?? 'best_value';
  const supportedOrigin = /koramangala/i.test(intent.origin ?? '');
  const supportedDestination = /kempegowda|airport|\bkia\b/i.test(intent.destination ?? '');
  if (!supportedOrigin || !supportedDestination) return { journeys: [], sortKey };

  const selectedJourney = DEFAULT_JOURNEYS.find(journey => journey.id === selectedJourneyId);
  let candidates = [...DEFAULT_JOURNEYS];

  if (intent.budget !== null) {
    candidates = candidates.filter(journey => journey.fare <= intent.budget!);
  }

  switch (intent.followUp) {
    case 'show_bus':
      candidates = candidates.filter(journey => journey.id === 'bus');
      break;
    case 'show_metro':
      candidates = candidates.filter(journey => journey.id === 'multimodal');
      break;
    case 'show_cab':
      candidates = candidates.filter(journey => journey.id === 'uber');
      break;
    case 'cheaper':
      if (selectedJourney) candidates = candidates.filter(journey => journey.fare < selectedJourney.fare);
      break;
    case 'faster':
      if (selectedJourney) candidates = candidates.filter(journey => journey.durationMin < selectedJourney.durationMin);
      break;
    case 'less_walking':
      // A walking preference should rank every route that meets the user's
      // hard constraints, not only routes strictly better than the currently
      // selected option. Otherwise the result changes unpredictably depending
      // on which card happened to be selected before the user spoke.
      // sortJourneys(..., 'least_walking') below orders these from least to most walking.
      break;
    default:
      break;
  }

  const journeys = sortJourneys(candidates, sortKey)
    .map(journey => withArrivalDeadline(journey, intent.arrivalDeadline));

  return { journeys, sortKey };
}
