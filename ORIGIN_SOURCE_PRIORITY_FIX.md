# Origin source priority and speech-ASR fix

## Resolution order

1. Origin explicitly spoken in the current request.
2. User-confirmed saved starting point.
3. Current device GPS fix when no origin was specified.

An explicit but unrecognised origin remains unresolved and triggers a clarification; the API must not silently substitute GPS.

## Speech-recognition variants

The parser now recognises Indic-script and Romanised Hindi origin connectors, including `से` and `se`, along with common Koramangala ASR spellings (`Koramangala`, `Koramangla`, `Koramngala`, `Kormangala`, `कोरमंगला`, `कोरामंगला`). It also recognises Romanised Hindi `kal`, common `rupaye/rupay` currency forms, and spoken amounts such as `saat sau rupaye`.

## Regression cases

The following are expected to resolve to Koramangala → Kempegowda International Airport, tomorrow at 08:00, with a ₹700 budget, even when the default origin passed by the client is Attavar, Mangaluru:

- `मुझे कोरमंगला से बेंगलोर एयरपोर्ट जाना है कल 8 AM तक पहुंचना है और मेरा बजट सात सौ रुपये है।`
- `मुझे Koramangala se Bangalore Airport jaana hai kal 8 AM tak pahunchna hai mera budget 700 rupaye hai`
- `Koramangala se Bengaluru airport kal 8 AM tak, budget saat sau rupaye`
- `kormangala se bangalore airport jaana hai kal 8 am tak mera budget 700 rupay hai`
- `from Koramangala to Bengaluru airport tomorrow by 8 AM, budget ₹700`

The spoken origin is applied to the active trip only. It does not overwrite the separately saved starting location.
