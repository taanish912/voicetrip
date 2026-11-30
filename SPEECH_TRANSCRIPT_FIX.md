# VoiceTrip speech transcript aggregation fix

The browser Speech Recognition API's `resultIndex` is the first result entry changed in the current event, not the beginning of the full utterance. The previous handler iterated only from `resultIndex` and replaced the transcript on every event. That could discard earlier recognized segments, causing the intent parser to miss a time or budget and ask for information the user had already spoken.

The updated handler rebuilds the transcript from all current result entries (index `0` through `results.length - 1`) for every event. This preserves the whole captured utterance before `onend` transitions the voice state to processing.

Regression phrase to test in Chrome with Hindi selected:

`मुझे कोरमंगला से बेंगलोर एयरपोर्ट जाना है कल 8 AM तक पहुंचना है और मेरा बजट सात सौ रुपये है।`

Expected parsed fields: origin `Koramangala, Bengaluru`, destination `Kempegowda International Airport`, arrival day `tomorrow`, arrival deadline `08:00`, budget `700`. No required clarification should be requested for this complete utterance.
