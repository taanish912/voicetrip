# VoiceTrip — Location and Routes Header Update

## Changes

- Removed the duplicate microphone button from the Routes screen's top header.
- Kept the floating microphone action button on the Routes screen.
- Replaced the static Home location pill with a `YOUR LOCATION` section and an editable starting-location control.
- Added an in-app location editor for an area, address or landmark.
- Added an option to reuse a saved home location when it differs from the current trip origin.
- Persisted the chosen trip origin in browser local storage (`voicetrip-origin-v1`).
- Added an explicit Routes empty-state explanation when the selected origin/destination is outside the prototype's supported Koramangala → Kempegowda Airport corridor.

## Scope and limitations

- Location entry is manual; this change does not request GPS permission or perform geocoding.
- The selected origin is used as the trip origin in the existing intent flow.
- The local demo route dataset still only supports Koramangala → Kempegowda Airport. Other locations can be saved, but the app correctly avoids showing unrelated demo estimates for them.
- No voice, fare, route-calculation, provider-booking or payment logic was changed.

## Local verification

- TypeScript/TSX transpile syntax checks passed for the changed files.
- ZIP integrity is checked when packaged.
- A full Next.js production build has not been run in this environment; run `npm run build` locally before deployment.


## Device location detection

The Home screen now requests browser location permission on first use. On success, it keeps latitude/longitude in app memory only and reverse-geocodes a concise area label through `/api/location/reverse` (OpenStreetMap Nominatim, with attribution and a 24-hour server cache). Users can retry location detection or enter a manual origin if permission is denied.

Important limitation: the current route planner still contains fixed Koramangala → Kempegowda Airport estimates. It will not display those values for a different origin. City-wide road routing and public-transport itinerary generation require a dedicated routing/transit data provider and are not represented as live in this build.
