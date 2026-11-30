# Hindi speech alternative selection fix

## Problem
The deterministic parser can extract Hindi and mixed Hindi/English deadlines when they are present in the transcript (for example `कल 8 AM`, `कल आठ ए एम`, `कल सुबह आठ बजे`). In microphone use, the browser's first speech hypothesis can omit the hour or AM/PM marker even when another hypothesis contains it.

## Change
- Request up to five Web Speech API alternatives instead of only one.
- Rebuild the complete utterance from all recognition segments.
- Score complete candidate transcripts with VoiceTrip's deterministic parser.
- Prefer candidates that preserve origin, destination, arrival deadline (or an explicitly ambiguous hour), arrival day, and budget.
- Use recognition confidence only as a tie-breaker.

## Safety
The app does not invent an arrival time. If every browser hypothesis omits the time, it still asks a focused clarification. This is a limitation of browser speech recognition, not something a deterministic parser can recover from an absent transcript.

## Manual verification
1. Select Hindi as the voice language.
2. Speak: `मुझे कोरमंगला से बेंगलोर एयरपोर्ट जाना है कल 8 AM तक पहुंचना है और मेरा बजट सात सौ रुपये है।`
3. Check the visible transcript and whether the route cards appear without a redundant arrival-time question.
4. If it still asks, inspect the visible transcript: if `8 AM` / `आठ बजे` is absent, the browser recognition service did not return that information in its alternatives.
