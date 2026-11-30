# Origin source and priority update

## Origin priority
1. Explicitly spoken origin for the active journey.
2. User-saved starting point.
3. Device GPS when no saved starting point exists.

## Source labels
- `device`: current location detected from browser GPS.
- `saved`: starting point explicitly saved by the user or in Profile.
- `spoken`: origin explicitly stated in the current voice journey.
- `unset`: no origin has been resolved yet.

The Home screen displays the origin source beneath the location chip.

## Persistence and privacy
- Saved origin labels are stored in localStorage under `voicetrip-origin-v2` (with a legacy `voicetrip-origin-v1` fallback).
- Precise GPS coordinates remain in memory only.
- Automatic GPS detection never deletes or replaces a saved origin.
- An explicit tap on **Use current location** switches the active origin to GPS and removes the saved override.
- A spoken origin applies to the current journey and does not overwrite the saved Home origin.
