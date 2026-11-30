# Hindi deadline capture regression fix

The deadline parser now covers mixed-language speech-to-text variants where the hour may be written as a digit or an Indic number word:

- `कल 8 AM तक`
- `कल आठ AM तक`
- `कल आठ ए एम तक`
- `कल आठ ए.एम. तक`
- `कल सुबह आठ बजे तक`
- `कल 8 बजे सुबह तक`
- Devanagari numerals such as `८ AM`

If speech recognition preserves the hour but drops AM/PM (for example, `कल आठ बजे तक` or `कल आठ तक`), the parser retains the hour and asks only the narrow AM/PM clarification. It must not ask the generic arrival-time question in that case.

The original utterance should resolve to:
- Origin: `Koramangala, Bengaluru`
- Destination: `Kempegowda International Airport`
- Arrival day: `tomorrow`
- Arrival deadline: `08:00`
- Budget: `700`
- Missing required fields: none

The app still depends on the browser's actual speech-to-text transcript. If the browser omits both the hour and AM/PM entirely, the app cannot safely infer a deadline; inspect the transcript and repeat the time in that case.
