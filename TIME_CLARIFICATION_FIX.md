# VoiceTrip time clarification fix

This update addresses repeated arrival-time questions after a complete Hindi/English mixed-language request.

Changes:
- Time extraction normalizes Devanagari, Kannada, Tamil and Telugu numerals before parsing.
- Accepts `8 AM`, `8 a.m.`, `8 ए एम`, `8 बजे AM`, `सुबह 8 बजे`, `8 बजे सुबह`, and equivalent PM forms.
- A genuinely ambiguous `कल 8 बजे` remains ambiguous and correctly asks AM or PM once.
- The optional Anthropic response can only fill fields that deterministic extraction did not find. It cannot replace a recognized `08:00` with null or malformed time text.
- Arrival day (`कल`) and budget (`सात सौ रुपये`) remain preserved during intent merging.

Regression checks cover the exact request:
`मुझे कोरमंगला से बेंगलोर एयरपोर्ट जाना है कल 8 AM तक पहुंचना है और मेरा बजट सात सौ रुपये है।`

Expected parsed values: Koramangala, Kempegowda International Airport, tomorrow, 08:00, ₹700, with no missing required fields.
