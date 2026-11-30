# Hindi voice clarification fix

## What changed
- The selected voice language is now sent with each `/api/chat` request.
- Clarification and recommendation messages are generated in Hindi, Kannada or Tamil when one of those voice languages is selected (English remains the default fallback for other configured languages).
- The Listen screen state labels, hints, cancel action and text fallback labels are localized for English, Hindi, Kannada and Tamil.
- A vague request for “a station” now asks which station instead of asking the generic “Where would you like to go?”.
- When the transcript mentions “8 hours” without a reliable AM/PM time, VoiceTrip asks the user to confirm 8 AM or 8 PM rather than guessing.
- The ₹700 budget is echoed back so the user can verify that it was understood.

## Reproduction test
Transcript:
`मुझे एक स्टेशन को जाना है और मुझे 8 hours के पहलेसे वाहन पहुंचाना है और मेरा बजट ₹700 है`

Expected clarification (Hindi): asks which station, confirms the ₹700 budget, and asks whether the intended deadline is 8 AM or 8 PM.

## End-to-end Hindi test for the supported demo corridor
Set the origin to Koramangala, then say:
`मुझे बेंगलुरु एयरपोर्ट जाना है और कल सुबह 8 बजे तक पहुंचना है और मेरा बजट ₹700 है`

Expected parsed fields:
- Destination: Kempegowda International Airport
- Arrival day: tomorrow
- Arrival time: 08:00
- Budget: ₹700

## Scope note
This change improves language-aware intent clarification and voice feedback. It does not add live routes, live fares, or any new supported route corridor. The currently configured route estimates remain limited to Koramangala → Kempegowda Airport.
