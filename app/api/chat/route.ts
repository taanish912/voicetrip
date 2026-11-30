import { NextRequest, NextResponse } from 'next/server';
import { generateResponse, mergeIntent, parseIntent, type ParsedIntent } from '@/lib/intentParser';
import { buildRecommendations } from '@/lib/routePlanner';

function isParsedIntent(value: unknown): value is ParsedIntent {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ParsedIntent>;
  return typeof candidate.raw === 'string' && 'destination' in candidate;
}


export async function GET() {
  return NextResponse.json({ status: 'ok', service: 'voicetrip-chat' });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = typeof body.text === 'string' ? body.text.trim() : '';

    if (!text) {
      return NextResponse.json({ error: 'No text provided' }, { status: 400 });
    }

    const conversationHistory = Array.isArray(body.conversationHistory) ? body.conversationHistory : [];
    const previousIntent = isParsedIntent(body.currentIntent) ? body.currentIntent : null;
    const origin = typeof body.origin === 'string' && body.origin.trim() ? body.origin.trim() : null;
    const originSource = body.originSource === 'device' || body.originSource === 'saved' || body.originSource === 'spoken'
      ? body.originSource
      : 'unset';
    const deviceCoordinates = body.originCoordinates && Number.isFinite(Number(body.originCoordinates.latitude)) && Number.isFinite(Number(body.originCoordinates.longitude))
      ? { latitude: Number(body.originCoordinates.latitude), longitude: Number(body.originCoordinates.longitude) }
      : null;
    const selectedJourneyId = typeof body.selectedJourneyId === 'string' ? body.selectedJourneyId : 'multimodal';
    const responseLanguage = typeof body.language === 'string' ? body.language : 'en-IN';

    // Always parse locally first: the core flow works without an LLM API key.
    const incomingIntent = parseIntent(text);
    // An explicit spoken 'from …' takes precedence over the device's current position.
    // Any explicit spoken origin (even an uncertain one) overrides GPS. If it
    // cannot be resolved, ask the user to repeat it rather than silently using
    // the device's location.
    const originCoordinates = (incomingIntent.originMentioned || incomingIntent.origin || (previousIntent?.originMentioned && !previousIntent.origin))
      ? null
      : deviceCoordinates;
    let intent = mergeIntent(previousIntent, incomingIntent, origin);
    let aiEnhanced = false;

    // Optional enhancement. Deterministic context merging remains authoritative.
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (apiKey && apiKey !== 'your_anthropic_api_key_here') {
      try {
        const systemPrompt = `You are VoiceTrip, a mobility copilot for Bengaluru, India.\n` +
          `Extract only facts explicitly stated or clearly implied by the latest user message. ` +
          `Use prior conversation for context, but do not invent fares, schedules or live availability. ` +
          `Return JSON only: {"destination": string|null, "budget": number|null, "arrivalDeadline": "HH:MM"|null, "arrivalDay": "today"|"tomorrow"|"day_after_tomorrow"|null, "priority": "best_value"|"fastest"|"cheapest"|"least_walking"|null, "followUp": "cheaper"|"faster"|"less_walking"|"show_bus"|"show_metro"|"show_cab"|null, "message": string}. ` +
          `Do not replace a previously known field with null unless the user explicitly removes it. Keep the message under two sentences.`;

        const messages = [
          ...conversationHistory.slice(-6).filter((turn: { role?: string; text?: string }) =>
            (turn.role === 'user' || turn.role === 'assistant') && typeof turn.text === 'string'
          ).map((turn: { role: 'user' | 'assistant'; text: string }) => ({ role: turn.role, content: turn.text })),
          { role: 'user' as const, content: text },
        ];

        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-6',
            max_tokens: 350,
            system: systemPrompt,
            messages,
          }),
          signal: AbortSignal.timeout(9000),
        });

        if (response.ok) {
          const data = await response.json();
          const raw = data.content?.[0]?.text ?? '';
          const parsedText = raw.replace(/```json|```/g, '').trim();
          const parsed = JSON.parse(parsedText) as Partial<ParsedIntent> & { message?: string };
          const aiDeadline = typeof parsed.arrivalDeadline === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.arrivalDeadline)
            ? parsed.arrivalDeadline
            : null;
          const aiIntent: ParsedIntent = {
            ...incomingIntent,
            // Deterministic extraction wins whenever it found a value. The
            // optional model may only fill gaps; it must not erase or replace
            // an explicit spoken time/day/budget already parsed locally.
            destination: incomingIntent.destination ?? (typeof parsed.destination === 'string' ? parsed.destination : null),
            budget: incomingIntent.budget ?? (typeof parsed.budget === 'number' ? parsed.budget : null),
            arrivalDeadline: incomingIntent.arrivalDeadline ?? aiDeadline,
            arrivalDay: incomingIntent.arrivalDay ?? parsed.arrivalDay ?? null,
            priority: incomingIntent.priority ?? parsed.priority ?? null,
            followUp: incomingIntent.followUp ?? parsed.followUp ?? null,
          };
          intent = mergeIntent(previousIntent, aiIntent, origin);
          aiEnhanced = true;
        }
      } catch {
        // Keep the deterministic result if the optional model call fails.
      }
    }

    const recommendationResult = intent.arrivalDeadline
      ? buildRecommendations(intent, selectedJourneyId)
      : { journeys: [], sortKey: intent.priority ?? 'best_value' as const };
    const { journeys: sorted, sortKey } = recommendationResult;
    const message = generateResponse(intent, sorted.length, responseLanguage);

    const supportedOrigin = /koramangala/i.test(intent.origin ?? '');
    const supportedDestination = /kempegowda|airport|\bkia\b/i.test(intent.destination ?? '');
    // A route is unsupported only after both endpoints are known. A missing
    // or uncertain spoken origin must trigger clarification, not the corridor
    // fallback message.
    const unsupportedCorridor = Boolean(intent.origin && intent.destination) && (!supportedOrigin || !supportedDestination);
    // Do not ask for extra details (such as AM/PM) when the requested
    // origin/destination is outside the only corridor backed by demo data.
    // Acknowledge the recognised destination and explain the limitation instead.
    const mentionsBudget = /\bbudget\b|बजट|ಬಜೆಟ್|ರೂಪಾಯಿ|பட்ஜெட்|ரூபாய்/i.test(text);
    const budgetNeedsClarification = mentionsBudget && intent.budget === null;
    const needsClarification = !intent.origin || !intent.destination || (!intent.arrivalDeadline && !unsupportedCorridor) || budgetNeedsClarification;
    let finalMessage = message;
    if (unsupportedCorridor) {
      if (originCoordinates) {
        if (responseLanguage.startsWith('hi')) {
          finalMessage = `मैंने आपका शुरुआती स्थान ${intent.origin} और गंतव्य ${intent.destination} समझ लिया है। अभी इस प्रोटोटाइप में केवल Koramangala → Kempegowda Airport के डेमो रूट अनुमान उपलब्ध हैं। इसलिए ${intent.destination} के लिए मैं गलत किराया या समय नहीं दिखाऊँगा।`;
        } else if (responseLanguage.startsWith('kn')) {
          finalMessage = `ನಿಮ್ಮ ಪ್ರಾರಂಭದ ಸ್ಥಳ ${intent.origin} ಮತ್ತು ಗಮ್ಯಸ್ಥಾನ ${intent.destination} ಎಂದು ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದೇನೆ. ಈ ಪ್ರೋಟೋಟೈಪ್‌ನಲ್ಲಿ ಈಗ Koramangala → Kempegowda Airport ಡೆಮೋ ಮಾರ್ಗದ ಅಂದಾಜುಗಳು ಮಾತ್ರ ಲಭ್ಯವಿವೆ. ಆದ್ದರಿಂದ ${intent.destination}ಗೆ ತಪ್ಪಾದ ದರ ಅಥವಾ ಸಮಯವನ್ನು ತೋರಿಸುವುದಿಲ್ಲ.`;
        } else if (responseLanguage.startsWith('ta')) {
          finalMessage = `உங்கள் தொடக்க இடம் ${intent.origin} மற்றும் இலக்கு ${intent.destination} என்பதைப் புரிந்துகொண்டேன். இந்த முன்மாதிரியில் தற்போது Koramangala → Kempegowda Airport மாதிரி வழிக்கான மதிப்பீடுகள் மட்டுமே உள்ளன. எனவே ${intent.destination}க்கு தவறான கட்டணம் அல்லது நேரத்தைக் காட்டமாட்டேன்.`;
        } else {
          finalMessage = `I understood your origin as ${intent.origin} and your destination as ${intent.destination}. This prototype only has demo estimates for Koramangala → Kempegowda Airport, so I won't invent a fare or travel time for ${intent.destination}.`;
        }
      } else if (responseLanguage.startsWith('hi')) {
        finalMessage = `मैंने आपका गंतव्य ${intent.destination} समझ लिया है। अभी इस प्रोटोटाइप में केवल Koramangala → Kempegowda Airport के डेमो रूट अनुमान उपलब्ध हैं, इसलिए मैं इस गंतव्य के लिए गलत किराया या समय नहीं दिखाऊँगा।`;
      } else if (responseLanguage.startsWith('kn')) {
        finalMessage = `ನಿಮ್ಮ ಗಮ್ಯಸ್ಥಾನ ${intent.destination} ಎಂದು ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದೇನೆ. ಈ ಪ್ರೋಟೋಟೈಪ್‌ನಲ್ಲಿ ಈಗ Koramangala → Kempegowda Airport ಡೆಮೋ ಮಾರ್ಗದ ಅಂದಾಜುಗಳು ಮಾತ್ರ ಲಭ್ಯವಿವೆ. ಆದ್ದರಿಂದ ಈ ಸ್ಥಳಕ್ಕೆ ತಪ್ಪಾದ ದರ ಅಥವಾ ಸಮಯವನ್ನು ತೋರಿಸುವುದಿಲ್ಲ.`;
      } else if (responseLanguage.startsWith('ta')) {
        finalMessage = `உங்கள் இலக்கு ${intent.destination} என்பதைப் புரிந்துகொண்டேன். இந்த முன்மாதிரியில் தற்போது Koramangala → Kempegowda Airport மாதிரி வழிக்கான மதிப்பீடுகள் மட்டுமே உள்ளன. எனவே இந்த இடத்திற்குத் தவறான கட்டணம் அல்லது நேரத்தைக் காட்டமாட்டேன்.`;
      } else {
        finalMessage = `I understood your destination as ${intent.destination}. This prototype currently has demo route estimates only for Koramangala → Kempegowda Airport, so I won't show an invented fare or travel time for this destination.`;
      }
    }

    return NextResponse.json({
      intent,
      // Never expose route cards while a required detail is still unresolved.
      journeys: needsClarification ? [] : sorted.map(journey => journey.id),
      sortKey,
      message: finalMessage,
      aiEnhanced,
      demoMode: !apiKey || apiKey === 'your_anthropic_api_key_here',
      needsClarification,
      unsupportedCorridor,
      dataSource: 'bengaluru_demo_estimates',
      originCoordinates,
      originSource,
      responseLanguage,
    });
  } catch (error) {
    console.error('VoiceTrip chat route error:', error);
    return NextResponse.json({ error: 'Unable to process this journey request.' }, { status: 500 });
  }
}
