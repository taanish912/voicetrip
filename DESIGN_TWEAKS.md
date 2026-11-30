# VoiceTrip design tweaks

This update applies the requested Home/Profile typography and avatar changes:

- Removed the top divider above the Home screen voice-language selector.
- Standardised all language chips to the same 14px font size, 20px line height, 600 weight and 44px minimum touch height.
- Kept the selector horizontally scrollable with snap behavior for additional languages.
- Switched the Latin interface typography from Inter to Figtree, matching the selected Wispr Flow-inspired direction.
- Added Noto Sans Devanagari, Noto Sans Kannada and Noto Sans Tamil as script-specific fallbacks for the Indic languages.
- Added a user-controlled profile photo picker. Images are resized to a maximum 512px dimension, compressed as JPEG, and stored locally in the existing profile localStorage record. The user can change or remove the photo.
- The Home screen profile shortcut displays the selected photo when present; otherwise it retains the neutral profile icon.

No account, cloud photo upload, or profile-image backend is introduced. Profile information remains local to the browser/device in this prototype.
