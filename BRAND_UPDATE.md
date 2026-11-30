# VoiceTrip brand and launch update

## Included
- Recreated the supplied VoiceTrip symbol and wordmark as transparent PNG assets in `public/brand/`.
- Replaced the text-only VoiceTrip wordmark in Home, Listen and Booking headers with the supplied logo artwork.
- Added a short first-load brand reveal using the standalone symbol and wordmark.
- Added browser tab and Apple home-screen icon assets using the standalone mark.
- Moved the Home voice-language selector outside the vertically scrolling content area. The language rail itself uses horizontal touch scrolling and contains 13 locale options.
- Added script-specific Noto font fallbacks for supported Indian scripts while retaining Figtree for Latin UI.
- Replaced the folded-map navigation glyph with a VoiceTrip-style location pin and updated map endpoints to use matching branded location markers.
- Increased the visibility of the cyan microphone ripple while retaining the Electric Blue microphone button.

## Language locales
English, Hindi, Kannada, Tamil, Telugu, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, Assamese and Urdu.

Speech recognition language availability is still dependent on the browser's installed Web Speech API implementation. A visible locale selector does not guarantee that every browser provides recognition for every locale.

## Validation
TypeScript/TSX syntax transpilation and ZIP integrity checks passed. A complete Next.js production build was not run in this environment because project dependencies are not installed here.
