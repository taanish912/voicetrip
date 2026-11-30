# VoiceTrip destination clarification fix

## What changed

The deterministic destination parser previously let a later phrase such as `reach by 8 AM` overwrite an earlier valid destination cue such as `go to Bangalore airport`. The parser then returned `destination: null`, causing the assistant to ask where the user wanted to go even though the transcript contained the airport.

The parser now:
- evaluates destination cues from left to right and only accepts a cue when a known place follows it;
- excludes the recognised origin from destination candidates;
- handles English `to B from A` and `from A to B` phrasing;
- supports additional Hindi spellings for Bengaluru/Bangalore Airport;
- recognises Bengaluru city separately from the airport, so city-only requests are not falsely routed as airport journeys.

## Regression cases verified

The following complete English, Hindi and code-switched utterances all resolve to Koramangala → Kempegowda International Airport, 08:00, ₹700, and four demo route options:

- `I wanna go to Bangalore airport from Koramangala and reach by 8 AM and my budget is ₹700`
- `I need to get from Koramangala to Bengaluru airport by 8 AM. Budget 700 rupees.`
- `मुझे कोरमंगला से बेंगलोर एयरपोर्ट जाना है कल 8 AM तक पहुंचना है और मेरा बजट सात सौ रुपये है।`
- `मुझे कोरमंगला से बेंगलुरु एयरपोर्ट जाना है कल सुबह 8 बजे तक पहुंचना है और मेरा बजट 700 रुपये है।`
- `मुझे कोरमंगला से बेंगलुरू एयरपोर्ट जाना है कल 8 AM तक पहुंचना है और मेरा बजट 700 रुपये है।`
- `Mujhe Koramangala se Bangalore airport jaana hai kal 8 AM tak pahunchna hai mera budget 700 rupaye hai`

A city-only destination such as `कोरमंगला से बेंगलुरु जाना है` is recognised as Bengaluru city, not silently converted to the airport. Since this prototype only has a Koramangala → Kempegowda Airport route dataset, the API should explain that the city-level corridor is not supported rather than inventing routes.

## Scope

This patch changes destination extraction only. It does not add live maps, transit schedules, provider prices, or additional route corridors. The browser's speech recognition must still include the important words in its transcript; the parser cannot recover words that the browser entirely omits.
