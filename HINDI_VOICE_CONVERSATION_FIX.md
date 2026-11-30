# VoiceTrip — Multilingual voice clarification loop fix

## What changed

- Clarification prompts now use the language of the recognized script (Hindi, Kannada, Tamil) even when the UI language selection is different.
- The selected/recognized response locale is sent to the chat API and used for speech synthesis.
- Speech synthesis selects a matching installed browser voice when available and always completes the callback on `end` or `error`.
- After VoiceTrip asks a clarification, it automatically reopens speech recognition for the next answer. If speech recognition is unavailable, the text input is opened instead.
- The assistant's clarification remains visible while the microphone listens for the answer.
- An ambiguous hour (for example, “8 hours” or bare “8 बजे”) is remembered across clarification turns. A reply such as “सुबह”, “AM”, “शाम” or “PM” resolves the pending time.
- Unsupported demo corridors are treated as an informational notice, not as an open clarification loop. This prevents the microphone from restarting indefinitely after the app explains that a route is not supported.

## Tested deterministic conversation

1. User: `मुझे एक स्टेशन को जाना है और मुझे 8 hours के पहलेसे वाहन पहुंचाना है और मेरा बजट ₹700 है`
2. VoiceTrip asks which station, in Hindi, and retains the ₹700 budget and ambiguous hour 8.
3. User: `मेजेस्टिक स्टेशन`
4. VoiceTrip asks whether 8 means morning or evening, in Hindi.
5. User: `सुबह`
6. The retained deadline resolves to `08:00` and the earlier destination/budget are preserved.

Also tested a complete Hindi airport request extracting Kempegowda Airport, tomorrow, 08:00 and ₹700.

## Important limitation

Browser speech recognition and speech-synthesis voices depend on the browser and installed OS language packs. If automatic microphone restart is blocked by the browser, the microphone displays its normal retry/error state; the user can tap the microphone or use the text input. The route dataset remains the Koramangala → Kempegowda Airport demonstration corridor.

## Follow-up correction: Hindi ASR variant for Majestic

- Added `मस्तिक` (the spelling returned by the supplied browser speech transcript) and common variants such as `मेजेस्टिक`, `मैजेस्टिक`, and `मजेस्टिक`, plus station/bus-stand forms, as aliases for Majestic Bus Terminal, Bengaluru.
- After recognising an out-of-demo destination, the API explicitly acknowledges the destination and explains that the current sample route dataset only covers Koramangala → Kempegowda Airport. It no longer sounds as though the destination was not heard.
- Regression scenario: the original Hindi request → assistant asks for station → user says `मस्तिक` → parser resolves Majestic and, if the deadline is still ambiguous, asks only AM/PM clarification.

- If the recognised destination is outside the supported demo corridor, VoiceTrip stops asking further route details and explains the limitation immediately. This avoids asking for AM/PM when no route can be produced for that destination.
