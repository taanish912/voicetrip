# VoiceTrip — Spoken Origin Precedence Fix

## Behaviour
- An explicitly spoken origin takes precedence over the device GPS location.
- The origin parser recognises the Hindi variants `कोरमंगला` and `कोरामंगला` as Koramangala, Bengaluru.
- If the utterance clearly contains an origin construction (for example, `... से ...`) but speech recognition did not identify the place name, the app does not silently substitute GPS. It asks the user to repeat the origin.
- A place-only answer such as `Koramangala` or `कोरमंगला` resolves the pending origin while preserving the destination, budget, and arrival deadline from the previous turn.
- A corridor is only considered unsupported once both origin and destination are known.
- Route IDs are not returned while a required detail is still awaiting clarification.

## Regression cases checked
1. `मुझे कोरमंगला से बेंगलोर एयरपोर्ट जाना है कल 8 AM तक पहुंचना है और मेरा बजट सात सौ रुपये है।`
   - Origin: Koramangala, Bengaluru
   - Destination: Kempegowda International Airport
   - Arrival: tomorrow, 08:00
   - Budget: ₹700
   - Result: four demo route options
2. ASR-mangled origin `विजय को मानने से ...`
   - Origin remains unresolved instead of falling back to Attavar GPS.
   - VoiceTrip asks the user to repeat the starting location.
3. Follow-up `Koramangala`
   - Resolves the pending origin.
   - Preserves destination, budget and arrival time.

## Data limitation
The demo route dataset still covers only Koramangala → Kempegowda Airport. GPS and origin precedence do not add live routing coverage for other corridors.
