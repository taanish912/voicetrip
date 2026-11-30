# Hindi route parsing regression fix

This update fixes the Hindi/code-switched request:

`मुझे कोरमंगला से बेंगलोर एयरपोर्ट जाना है कल 8 AM तक पहुंचना है और मेरा बजट से रूपी है`

The deterministic parser now:
- Recognises `कोरमंगला से` as the explicit origin.
- Recognises `बेंगलोर एयरपोर्ट` / `बैंगलोर एयरपोर्ट` as Kempegowda International Airport.
- Preserves `कल 8 AM` as tomorrow at 08:00.
- Asks for the budget amount if the transcript contains a budget cue but the amount was not recognised. It does not invent a value.
- Parses `सात सौ रुपये` and Devanagari digits such as `७०० रुपये` as ₹700.
- Merges that answer into the pending trip and returns the four supported Koramangala → Airport demo options.

The fare and duration data remain illustrative prototype estimates, not live provider data.
