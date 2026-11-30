# Hindi budget clarification fix

This update addresses Hindi speech-recognition transcripts where the amount is dropped but the budget cue remains (for example, `मेरा बजट ... रुपये है`).

- The parser preserves the origin, destination, date and arrival deadline already extracted.
- It asks only for the missing budget amount; it does not guess the amount.
- A short answer such as `सात सौ`, `700`, `₹700`, or `सात सौ रुपये` is interpreted as the pending budget answer when VoiceTrip had just asked for the budget.
- Route results are withheld while required information is unresolved, rather than showing unfiltered options and asking a follow-up at the same time.
- Once the amount is supplied, the existing journey context is retained and route recommendations are generated.

For the example transcript `मुझे कोरमंगला से बेंगलोर एयरपोर्ट जाना है कल 8 AM तक पहुंचना है और मेरा बजट से रूपी है।`, the parser resolves:

- Origin: Koramangala, Bengaluru
- Destination: Kempegowda International Airport
- Arrival: tomorrow, 08:00
- Budget: missing (speech transcript did not contain an amount)

VoiceTrip then asks for the amount. It does not infer ₹700 from an incomplete transcript.
