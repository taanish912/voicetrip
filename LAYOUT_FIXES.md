# VoiceTrip layout fixes

## What changed

- The bottom navigation is now part of the phone-frame flex layout rather than an absolutely positioned overlay. Screens receive only the space above the navigation, so content cannot sit underneath it.
- The Home screen now has an explicit `VOICE LANGUAGE` section above the bottom navigation. English, Hindi, Kannada and Tamil are visible as horizontally scrollable chips; additional supported languages can be appended to `LANGS`.
- The Home content can scroll vertically on shorter viewports instead of clipping the language selector.
- The Map tab icon is a simple folded-map outline without a location-pin drawn over it.
- The schematic route path and endpoint markers have been moved upward so the destination remains visible above the map details sheet.
- The map screen labels the graphic as a schematic preview and starts with the details sheet collapsed. Users can expand it to inspect transport segments.
- The map details sheet is scrollable and no longer shares the same bottom area as the persistent tab bar.
- Added the Tailwind CSS 4 PostCSS plugin dependency and `postcss.config.mjs` for clean installs.

## Apply locally

From the directory containing this ZIP:

```bash
unzip -o voicetrip-layout-overlap-fix.zip -d .
cd voicetrip
npm install
rm -rf .next
npm run dev
```

Open `http://localhost:3000` and verify Home, Routes, Map and History. Do not deploy until the local UI is checked.

## Notes

- The Home language selector currently lists English, Hindi, Kannada and Tamil, which are the languages represented by the current prototype's speech/intent path. Add more only when their speech recognition and intent handling have been tested.
- The route map is a schematic visualization, not a live street map or navigation feed.
