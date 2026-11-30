export interface VoiceLanguage {
  code: string;
  label: string;
  englishName: string;
  script: string;
}

// Speech recognition availability varies by browser and operating system.
// These locale codes are passed through to the browser's Web Speech API.
export const VOICE_LANGUAGES: VoiceLanguage[] = [
  { code: 'en-IN', label: 'English', englishName: 'English', script: 'Latin' },
  { code: 'hi-IN', label: 'हिन्दी', englishName: 'Hindi', script: 'Devanagari' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ', englishName: 'Kannada', script: 'Kannada' },
  { code: 'ta-IN', label: 'தமிழ்', englishName: 'Tamil', script: 'Tamil' },
  { code: 'te-IN', label: 'తెలుగు', englishName: 'Telugu', script: 'Telugu' },
  { code: 'ml-IN', label: 'മലയാളം', englishName: 'Malayalam', script: 'Malayalam' },
  { code: 'mr-IN', label: 'मराठी', englishName: 'Marathi', script: 'Devanagari' },
  { code: 'bn-IN', label: 'বাংলা', englishName: 'Bengali', script: 'Bengali' },
  { code: 'gu-IN', label: 'ગુજરાતી', englishName: 'Gujarati', script: 'Gujarati' },
  { code: 'pa-IN', label: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', script: 'Gurmukhi' },
  { code: 'or-IN', label: 'ଓଡ଼ିଆ', englishName: 'Odia', script: 'Odia' },
  { code: 'as-IN', label: 'অসমীয়া', englishName: 'Assamese', script: 'Bengali' },
  { code: 'ur-IN', label: 'اردو', englishName: 'Urdu', script: 'Arabic' },
];


export interface VoiceUiCopy {
  ready: string; listening: string; processing: string; responding: string; speaking: string; error: string;
  tapToSpeak: string; tapToStop: string; understanding: string; findingRoutes: string; stopSpeaking: string; retry: string;
  cancel: string; typeInstead: string; hideKeyboard: string; inputPlaceholder: string; go: string;
  noSpeech: string; requestFailed: string;
}

const VOICE_UI_COPY: Record<string, VoiceUiCopy> = {
  en: {
    ready: 'Ready', listening: 'Listening...', processing: 'Processing...', responding: 'VoiceTrip is responding...', speaking: 'Speaking...', error: 'Error',
    tapToSpeak: 'Tap the microphone to speak', tapToStop: 'Tap to stop speaking', understanding: 'Understanding your request', findingRoutes: 'Finding routes for you', stopSpeaking: 'Tap to stop', retry: 'Tap to try again',
    cancel: 'Cancel', typeInstead: 'Type instead', hideKeyboard: 'Hide keyboard', inputPlaceholder: 'Airport by 8 AM tomorrow, under ₹700', go: 'Go', noSpeech: 'No speech detected. Please try again or type your destination.', requestFailed: 'Could not process that request. Please try again or use text input.',
  },
  hi: {
    ready: 'तैयार', listening: 'सुन रहा हूँ...', processing: 'समझ रहा हूँ...', responding: 'VoiceTrip जवाब दे रहा है...', speaking: 'बोल रहा हूँ...', error: 'त्रुटि',
    tapToSpeak: 'बोलने के लिए माइक्रोफ़ोन दबाएं', tapToStop: 'बोलना रोकने के लिए दबाएं', understanding: 'आपकी बात समझ रहा हूँ', findingRoutes: 'आपके लिए रास्ते खोज रहा हूँ', stopSpeaking: 'आवाज़ रोकने के लिए दबाएं', retry: 'फिर से कोशिश करने के लिए दबाएं',
    cancel: 'रद्द करें', typeInstead: 'टाइप करें', hideKeyboard: 'कीबोर्ड छिपाएं', inputPlaceholder: 'कल सुबह 8 बजे एयरपोर्ट, ₹700 के अंदर', go: 'जाएं', noSpeech: 'आवाज़ सुनाई नहीं दी। फिर से बोलें या अपना गंतव्य टाइप करें।', requestFailed: 'अनुरोध पूरा नहीं हो सका। फिर से कोशिश करें या टाइप करें।',
  },
  kn: {
    ready: 'ಸಿದ್ಧ', listening: 'ಕೇಳುತ್ತಿದ್ದೇನೆ...', processing: 'ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲಾಗುತ್ತಿದೆ...', responding: 'VoiceTrip ಉತ್ತರಿಸುತ್ತಿದೆ...', speaking: 'ಮಾತನಾಡುತ್ತಿದೆ...', error: 'ದೋಷ',
    tapToSpeak: 'ಮಾತನಾಡಲು ಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿರಿ', tapToStop: 'ಮಾತು ನಿಲ್ಲಿಸಲು ಒತ್ತಿರಿ', understanding: 'ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲಾಗುತ್ತಿದೆ', findingRoutes: 'ನಿಮಗಾಗಿ ಮಾರ್ಗಗಳನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ', stopSpeaking: 'ಮಾತು ನಿಲ್ಲಿಸಲು ಒತ್ತಿರಿ', retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಲು ಒತ್ತಿರಿ',
    cancel: 'ರದ್ದುಮಾಡಿ', typeInstead: 'ಬದಲಿಗೆ ಟೈಪ್ ಮಾಡಿ', hideKeyboard: 'ಕೀಬೋರ್ಡ್ ಮರೆಮಾಡಿ', inputPlaceholder: 'ನಾಳೆ ಬೆಳಿಗ್ಗೆ 8ಕ್ಕೆ ವಿಮಾನ ನಿಲ್ದಾಣ, ₹700 ಒಳಗೆ', go: 'ಮುಂದುವರಿಸಿ', noSpeech: 'ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಮಾತನಾಡಿ ಅಥವಾ ಗಮ್ಯಸ್ಥಾನವನ್ನು ಟೈಪ್ ಮಾಡಿ.', requestFailed: 'ವಿನಂತಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
  },
  ta: {
    ready: 'தயார்', listening: 'கேட்கிறேன்...', processing: 'செயலாக்கப்படுகிறது...', responding: 'VoiceTrip பதிலளிக்கிறது...', speaking: 'பேசுகிறது...', error: 'பிழை',
    tapToSpeak: 'பேச மைக்ரோஃபோனைத் தட்டவும்', tapToStop: 'பேசுவதை நிறுத்தத் தட்டவும்', understanding: 'உங்கள் கோரிக்கையைப் புரிந்துகொள்கிறது', findingRoutes: 'உங்களுக்கான வழிகளைத் தேடுகிறது', stopSpeaking: 'நிறுத்தத் தட்டவும்', retry: 'மீண்டும் முயற்சிக்கத் தட்டவும்',
    cancel: 'ரத்து செய்', typeInstead: 'தட்டச்சு செய்', hideKeyboard: 'விசைப்பலகையை மறை', inputPlaceholder: 'நாளை காலை 8 மணிக்கு விமான நிலையம், ₹700க்குள்', go: 'செல்', noSpeech: 'குரல் கேட்கவில்லை. மீண்டும் பேசவும் அல்லது இடத்தைத் தட்டச்சு செய்யவும்.', requestFailed: 'கோரிக்கையைச் செயல்படுத்த முடியவில்லை. மீண்டும் முயற்சிக்கவும் அல்லது தட்டச்சு செய்யவும்.',
  },
};

export function getVoiceUiCopy(language: string): VoiceUiCopy {
  const script = (language || 'en-IN').toLowerCase().split('-')[0];
  return VOICE_UI_COPY[script] ?? VOICE_UI_COPY.en;
}

/** Choose the response/voice locale from the selected language and the script
 * actually recognised. This handles users who code-switch or whose browser
 * returns a regional-language transcript despite an English UI selection.
 */
export function detectResponseLanguage(text: string, selectedLanguage = 'en-IN'): string {
  if (/[\u0900-\u097F]/u.test(text)) return 'hi-IN';
  if (/[\u0C80-\u0CFF]/u.test(text)) return 'kn-IN';
  if (/[\u0B80-\u0BFF]/u.test(text)) return 'ta-IN';
  return selectedLanguage || 'en-IN';
}
