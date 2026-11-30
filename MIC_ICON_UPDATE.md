# VoiceTrip microphone icon update

- Added a shared outlined SVG microphone glyph in `components/MicIcon.tsx`.
- Replaced microphone emoji in the Routes header action and floating action button.
- Replaced the microphone emoji in ListenScreen with the same SVG glyph; processing and stop states retain dedicated indicators.
- Reused the shared glyph on Home so the microphone mark is consistent across the app.
- No route, voice-recognition, or navigation logic was changed.
