// Deterministic mobility-intent parser. Designed to keep the core demo usable
// even when no external LLM key or network connection is configured.

export type ArrivalDay = 'today' | 'tomorrow' | 'day_after_tomorrow' | null;
export type Priority = 'best_value' | 'fastest' | 'cheapest' | 'least_walking' | null;
export type FollowUp = 'cheaper' | 'faster' | 'less_walking' | 'show_bus' | 'show_metro' | 'show_cab' | null;

export interface ParsedIntent {
  destination: string | null;
  origin: string | null;
  /** True when the user explicitly described an origin, even if ASR could not resolve its place name. */
  originMentioned: boolean;
  budget: number | null;
  arrivalDeadline: string | null; // HH:MM, 24-hour format
  ambiguousTimeHour: number | null; // hour mentioned without a clear AM/PM
  arrivalDay: ArrivalDay;
  priority: Priority;
  followUp: FollowUp;
  missingFields: string[];
  confidence: 'high' | 'medium' | 'low';
  raw: string;
}

// Known Bengaluru destinations and common English / Indic-script variants.
// Unknown destinations are handled by the generic "to <place>" parser below.
const DEST_MAP: Record<string, string> = {
  'kempegowda international airport': 'Kempegowda International Airport',
  'bangalore international airport': 'Kempegowda International Airport',
  'bengaluru international airport': 'Kempegowda International Airport',
  'bengalore airport': 'Kempegowda International Airport',
  'banglore airport': 'Kempegowda International Airport',
  'kempegowda airport': 'Kempegowda International Airport',
  'bengaluru airport': 'Kempegowda International Airport',
  'bangalore airport': 'Kempegowda International Airport',
  'बेंगलुरु एयरपोर्ट': 'Kempegowda International Airport',
  'बेंगलुरू एयरपोर्ट': 'Kempegowda International Airport',
  'बेंगलुरु का एयरपोर्ट': 'Kempegowda International Airport',
  'बेंगलूरु एयरपोर्ट': 'Kempegowda International Airport',
  'बेंगलोर एयरपोर्ट': 'Kempegowda International Airport',
  'बैंगलोर एयरपोर्ट': 'Kempegowda International Airport',
  'बंगलोर एयरपोर्ट': 'Kempegowda International Airport',
  'बेंगलुरु हवाई अड्डा': 'Kempegowda International Airport',
  'बेंगलुरु हवाई अड्डे': 'Kempegowda International Airport',
  'बेंगलुरू हवाई अड्डा': 'Kempegowda International Airport',
  'बैंगलोर हवाई अड्डा': 'Kempegowda International Airport',
  airport: 'Kempegowda International Airport',
  kia: 'Kempegowda International Airport',
  'kempegowda ವಿಮಾನ ನಿಲ್ದಾಣ': 'Kempegowda International Airport',
  'ಕೆಂಪೇಗೌಡ ವಿಮಾನ ನಿಲ್ದಾಣ': 'Kempegowda International Airport',
  'ವಿಮಾನ ನಿಲ್ದಾಣ': 'Kempegowda International Airport',
  'हवाई अड्डा': 'Kempegowda International Airport',
  'हवाई अड्डे': 'Kempegowda International Airport',
  'एयरपोर्ट': 'Kempegowda International Airport',
  'விமான நிலையம்': 'Kempegowda International Airport',
  // City-only aliases are kept distinct from the airport. They prevent an
  // otherwise valid "Koramangala se Bengaluru" request from being treated as
  // an unknown destination, while the corridor guard still prevents invented
  // airport estimates for a city-level destination.
  bengaluru: 'Bengaluru, Karnataka',
  bangalore: 'Bengaluru, Karnataka',
  'ಬेंगलೂರು': 'Bengaluru, Karnataka',
  'ಬೆಂಗಳೂರು': 'Bengaluru, Karnataka',
  'बेंगलुरु': 'Bengaluru, Karnataka',
  'बेंगलूरु': 'Bengaluru, Karnataka',
  'बेंगलोर': 'Bengaluru, Karnataka',
  'बैंगलोर': 'Bengaluru, Karnataka',
  'பெங்களூர்': 'Bengaluru, Karnataka',
  'mg road metro': 'MG Road Metro Station',
  'mg road': 'MG Road, Bengaluru',
  'ಎಂಜಿ ರಸ್ತೆ': 'MG Road, Bengaluru',
  'एमजी रोड': 'MG Road, Bengaluru',
  'எம்ஜி ரோடு': 'MG Road, Bengaluru',
  majestic: 'Majestic Bus Terminal, Bengaluru',
  'majestic station': 'Majestic Bus Terminal, Bengaluru',
  'majestic bus station': 'Majestic Bus Terminal, Bengaluru',
  'majestic bus stand': 'Majestic Bus Terminal, Bengaluru',
  'ಮೆಜೆಸ್ಟಿಕ್': 'Majestic Bus Terminal, Bengaluru',
  'ಮೆಜೆಸ್ಟಿಕ್ ನಿಲ್ದಾಣ': 'Majestic Bus Terminal, Bengaluru',
  'ಮೆಜೆಸ್ಟಿಕ್ ಬಸ್ ನಿಲ್ದಾಣ': 'Majestic Bus Terminal, Bengaluru',
  'मेजेस्टिक': 'Majestic Bus Terminal, Bengaluru',
  'मेजेस्टिक स्टेशन': 'Majestic Bus Terminal, Bengaluru',
  'मैजेस्टिक': 'Majestic Bus Terminal, Bengaluru',
  'मैजेस्टिक स्टेशन': 'Majestic Bus Terminal, Bengaluru',
  'मजेस्टिक': 'Majestic Bus Terminal, Bengaluru',
  'मजेस्टिक स्टेशन': 'Majestic Bus Terminal, Bengaluru',
  // Common Hindi speech-recognition truncation/misrecognition for "Majestic".
  // In this Bengaluru mobility context, "मस्तिक" refers to Majestic.
  'मस्तिक': 'Majestic Bus Terminal, Bengaluru',
  'मस्तिक स्टेशन': 'Majestic Bus Terminal, Bengaluru',
  'मस्तिक बस स्टैंड': 'Majestic Bus Terminal, Bengaluru',
  'மெஜஸ்டிக்': 'Majestic Bus Terminal, Bengaluru',
  'மெஜஸ்டிக் நிலையம்': 'Majestic Bus Terminal, Bengaluru',
  whitefield: 'Whitefield, Bengaluru',
  'ವೈಟ್‌ಫೀಲ್ಡ್': 'Whitefield, Bengaluru',
  'व्हाइटफील्ड': 'Whitefield, Bengaluru',
  'வைட்ஃபீல்ட்': 'Whitefield, Bengaluru',
  'electronic city': 'Electronic City, Bengaluru',
  'koramangala': 'Koramangala, Bengaluru',
  'koramangla': 'Koramangala, Bengaluru',
  'koramngala': 'Koramangala, Bengaluru',
  'kormangala': 'Koramangala, Bengaluru',
  'ಕೋರಮಂಗಲ': 'Koramangala, Bengaluru',
  'कोरमंगला': 'Koramangala, Bengaluru',
  'कोरामंगला': 'Koramangala, Bengaluru',
  'कोरमंगला बेंगलुरु': 'Koramangala, Bengaluru',
  'கொரமங்கலா': 'Koramangala, Bengaluru',
  indiranagar: 'Indiranagar, Bengaluru',
  'brigade road': 'Brigade Road, Bengaluru',
  'ub city': 'UB City, Bengaluru',
  'cubbon park': 'Cubbon Park, Bengaluru',
  'manyata tech park': 'Manyata Tech Park, Bengaluru',
  hebbal: 'Hebbal, Bengaluru',
  'silk board': 'Silk Board, Bengaluru',
  'jp nagar': 'JP Nagar, Bengaluru',
  jayanagar: 'Jayanagar, Bengaluru',
  'jaya nagar': 'Jayanagar, Bengaluru',
};

const WORD_NUMS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000,
};

function parseWordNumber(text: string): number | null {
  const words = text.toLowerCase().trim().split(/\s+/);
  let result = 0;
  let current = 0;
  let found = false;

  for (const word of words) {
    if (WORD_NUMS[word] === undefined) continue;
    found = true;
    if (word === 'hundred') {
      current = (current || 1) * 100;
    } else if (word === 'thousand') {
      result += (current || 1) * 1000;
      current = 0;
    } else {
      current += WORD_NUMS[word];
    }
  }

  const value = result + current;
  return found && value > 0 ? value : null;
}

function normalizeIndicDigits(text: string): string {
  const digitSets = [
    ['०१२३४५६७८९', '0123456789'],
    ['೦೧೨೩೪೫೬೭೮೯', '0123456789'],
    ['௦௧௨௩௪௫௬௭௮௯', '0123456789'],
    ['౦౧౨౩౪౫౬౭౮౯', '0123456789'],
  ] as const;
  let normalized = text;
  for (const [source, target] of digitSets) {
    normalized = [...source].reduce((value, digit, index) => value.replaceAll(digit, target[index]), normalized);
  }
  return normalized;
}

const HINDI_NUMBER_WORDS: Record<string, number> = {
  शून्य: 0, एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5,
  छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  ग्यारह: 11, बारह: 12, तेरह: 13, चौदह: 14, पंद्रह: 15, पन्द्रह: 15,
  सोलह: 16, सत्रह: 17, अठारह: 18, उन्नीस: 19, बीस: 20,
  तीस: 30, चालीस: 40, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90,
};

function parseHindiAmountWords(phrase: string): number | null {
  const tokens = phrase.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return null;
  let total = 0;
  let group = 0;
  let found = false;
  for (const token of tokens) {
    if (token === 'सौ') {
      group = (group || 1) * 100;
      found = true;
    } else if (token === 'हजार' || token === 'हज़ार') {
      total += (group || 1) * 1000;
      group = 0;
      found = true;
    } else if (token === 'लाख') {
      total += (group || 1) * 100000;
      group = 0;
      found = true;
    } else if (HINDI_NUMBER_WORDS[token] !== undefined) {
      group += HINDI_NUMBER_WORDS[token];
      found = true;
    } else {
      return null;
    }
  }
  const value = total + group;
  return found && value > 0 ? value : null;
}

const ROMAN_HINDI_NUMBER_WORDS: Record<string, number> = {
  shunya: 0, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, panch: 5, paanch: 5,
  chhah: 6, cheh: 6, saat: 7, sat: 7, aath: 8, aat: 8, nau: 9, nav: 9, das: 10,
  gyarah: 11, gyaarah: 11, barah: 12, baraah: 12, terah: 13, chaudah: 14,
  pandrah: 15, pandraah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19,
  bees: 20, bis: 20, tees: 30, chalis: 40, chaalis: 40, pachas: 50,
  pachaas: 50, saath: 60, sattar: 70, assi: 80, nabbe: 90,
};

function parseRomanHindiAmountWords(phrase: string): number | null {
  const tokens = phrase.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let total = 0;
  let group = 0;
  let found = false;
  for (const token of tokens) {
    if (token === 'sau') {
      group = (group || 1) * 100;
      found = true;
    } else if (token === 'hazar' || token === 'hazaar') {
      total += (group || 1) * 1000;
      group = 0;
      found = true;
    } else if (token === 'lakh') {
      total += (group || 1) * 100000;
      group = 0;
      found = true;
    } else if (ROMAN_HINDI_NUMBER_WORDS[token] !== undefined) {
      group += ROMAN_HINDI_NUMBER_WORDS[token];
      found = true;
    } else {
      return null;
    }
  }
  const value = total + group;
  return found && value > 0 ? value : null;
}

function extractBudget(text: string): number | null {
  const normalized = normalizeIndicDigits(text);
  const currencyPrefix = normalized.match(/(?:₹|\brs\.?\s*|\binr\s*)(\d[\d,]*)/i);
  if (currencyPrefix) return Number(currencyPrefix[1].replace(/,/g, ''));

  const currencySuffix = normalized.match(/(\d[\d,]*)\s*(?:rupees?|rupaye|rupay|rupiya|rupia|rs\.?|inr|रुपये|रुपए|रुपया|ರೂಪಾಯಿ|ರೂ|ரூபாய்)/i);
  if (currencySuffix) return Number(currencySuffix[1].replace(/,/g, ''));

  const explicitDigits = normalized.match(/\b(?:budget|under|below|less than|up to|within|spend(?:ing)?|limit|बजट)(?:\s+is|\s+of)?\s*(?:₹|rs\.?\s*|inr\s*)?(\d[\d,]{1,})\b/i);
  if (explicitDigits) return Number(explicitDigits[1].replace(/,/g, ''));

  // Common Hindi ASR output: "सात सौ रुपये", "मेरा बजट सात सौ है".
  const hindiAmount = normalized.match(/((?:(?:शून्य|एक|दो|तीन|चार|पांच|पाँच|छह|छः|सात|आठ|नौ|दस|ग्यारह|बारह|तेरह|चौदह|पंद्रह|पन्द्रह|सोलह|सत्रह|अठारह|उन्नीस|बीस|तीस|चालीस|पचास|साठ|सत्तर|अस्सी|नब्बे|सौ|हजार|हज़ार|लाख)\s*)+)(?:रुपये|रुपए|रुपया|रूपये|रूपए|रूपया)/i);
  if (hindiAmount) {
    const amount = parseHindiAmountWords(hindiAmount[1]);
    if (amount !== null) return amount;
  }

  // Common Latin-script Hindi ASR output: 'budget saat sau rupaye' or 'saat sau rupaye'.
  const romanHindiAmount = normalized.match(/((?:(?:shunya|ek|do|teen|char|chaar|panch|paanch|chhah|cheh|sat|saat|aath|aat|nau|nav|das|gyarah|gyaarah|barah|baraah|terah|chaudah|pandrah|pandraah|solah|satrah|atharah|unnis|bees|bis|tees|chalis|chaalis|pachas|pachaas|saath|sattar|assi|nabbe|sau|hazar|hazaar|lakh)\s*)+)(?:rupaye|rupay|rupiya|rupia|rupees?)\b/i);
  if (romanHindiAmount) {
    const amount = parseRomanHindiAmountWords(romanHindiAmount[1]);
    if (amount !== null) return amount;
  }

  // Also accept 'mera budget saat sau hai' where ASR drops the currency word.
  const romanHindiBudgetCue = normalized.match(/\b(?:mera|meri|my)\s+budget\s+(?:(?:hai|is)\s+)?((?:shunya|ek|do|teen|char|chaar|panch|paanch|chhah|cheh|sat|saat|aath|aat|nau|nav|das|gyarah|gyaarah|barah|baraah|terah|chaudah|pandrah|pandraah|solah|satrah|atharah|unnis|bees|bis|tees|chalis|chaalis|pachas|pachaas|saath|sattar|assi|nabbe|sau|hazar|hazaar|lakh)(?:\s+(?:shunya|ek|do|teen|char|chaar|panch|paanch|chhah|cheh|sat|saat|aath|aat|nau|nav|das|gyarah|gyaarah|barah|baraah|terah|chaudah|pandrah|pandraah|solah|satrah|atharah|unnis|bees|bis|tees|chalis|chaalis|pachas|pachaas|saath|sattar|assi|nabbe|sau|hazar|hazaar|lakh)){0,3})\b/i);
  if (romanHindiBudgetCue) {
    const amount = parseRomanHindiAmountWords(romanHindiBudgetCue[1]);
    if (amount !== null) return amount;
  }

  // Only interpret spoken English number words as a budget when a budget/cost cue exists.
  const explicitWords = normalized.match(/\b(?:budget|under|below|less than|up to|within|spend(?:ing)?|limit)(?:\s+is|\s+of)?\s+((?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)(?:\s+(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)){0,3})\b/i);
  if (explicitWords) return parseWordNumber(explicitWords[1]);

  return null;
}

function numberWordToDigit(value: string): number | null {
  return WORD_NUMS[value.toLowerCase()] ?? null;
}

const INDIC_HOUR_WORDS: Record<string, number> = {
  'ಒಂದು': 1, 'ಎರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ಐದು': 5, 'ಆರು': 6,
  'ಏಳು': 7, 'ಎಂಟು': 8, 'ಒಂಬತ್ತು': 9, 'ಹತ್ತು': 10, 'ಹನ್ನೊಂದು': 11, 'ಹನ್ನೆರಡು': 12,
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6,
  'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12,
  'ஒன்று': 1, 'ஒரு': 1, 'இரண்டு': 2, 'மூன்று': 3, 'நான்கு': 4, 'ஐந்து': 5,
  'ஆறு': 6, 'ஏழு': 7, 'எட்டு': 8, 'ஒன்பது': 9, 'பத்து': 10,
  'பதினொன்று': 11, 'பன்னிரண்டு': 12,
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractTime(text: string): string | null {
  // Normalize Indic numerals first (e.g. ८ AM -> 8 AM) while preserving
  // the original transcript elsewhere for display and conversation history.
  const normalized = normalizeIndicDigits(text).normalize('NFC');

  const to24Hour = (rawHour: string, rawMinute: string | undefined, rawPeriod: string): string | null => {
    let hour = Number(rawHour);
    const minute = Number(rawMinute || 0);
    const period = /^(?:p|पी)/i.test(rawPeriod) ? 'pm' : 'am';
    if (hour < 1 || hour > 12 || minute > 59 || (period !== 'am' && period !== 'pm')) return null;
    if (period === 'pm' && hour !== 12) hour += 12;
    if (period === 'am' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  };

  // Accept common browser ASR variants: 8 AM, 8 a.m., 8 ए एम, 8 पी एम,
  // and the same forms followed by Indic words such as बजे / तक.
  const explicit = normalized.match(/(\d{1,2})(?::([0-5]\d))?\s*(?:(?:बजे|बजकर|ಗಂಟೆ|ಗಂಟೆಗೆ|மணி|மணிக்கு)\s*)?(a\.?\s*m\.?|p\.?\s*m\.?|ए\s*\.?\s*एम|पी\s*\.?\s*एम)(?![a-z])/iu);
  if (explicit) {
    const period = /^(?:p|पी)/i.test(explicit[3]) ? 'pm' : 'am';
    const resolved = to24Hour(explicit[1], explicit[2], period);
    if (resolved) return resolved;
  }

  // Hindi/Kannada/Tamil ASR often spells the hour as a word even when
  // the user says AM/PM in English (e.g. "आठ ए एम", "ಎಂಟು AM").
  // Treat these as explicit times, not as missing or ambiguous deadlines.
  const indicHourPattern = Object.keys(INDIC_HOUR_WORDS)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join('|');
  const indicWordExplicit = normalized.match(new RegExp(
    `(?:${indicHourPattern})\\s*(?:(?:बजे|बजकर|ಗಂಟೆ|ಗಂಟೆಗೆ|மணி|மணிக்கு)\\s*)?(a\\.?\\s*m\\.?|p\\.?\\s*m\\.?|ए\\s*\\.?\\s*एम|पी\\s*\\.?\\s*एम)`,
    'iu',
  ));
  if (indicWordExplicit) {
    const hourToken = indicWordExplicit[0].match(new RegExp(`^(${indicHourPattern})`, 'iu'))?.[1];
    const hour = hourToken ? INDIC_HOUR_WORDS[hourToken] : null;
    const period = /^(?:p|पी)/i.test(indicWordExplicit[1]) ? 'pm' : 'am';
    if (hour !== null && hour !== undefined) {
      const resolved = to24Hour(String(hour), undefined, period);
      if (resolved) return resolved;
    }
  }

  const military = normalized.match(/(?:^|[^\d])([01]?\d|2[0-3]):([0-5]\d)(?!\d)/);
  if (military) return `${String(Number(military[1])).padStart(2, '0')}:${military[2]}`;

  const spoken = normalized.match(/\b(?:by|before|at|around|reach|arrive)\s+(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\s*(am|pm))?\b/i);
  if (spoken) {
    let hour = numberWordToDigit(spoken[1]);
    if (hour === null) return null;
    const period = spoken[2]?.toLowerCase();
    if (period === 'pm' && hour !== 12) hour += 12;
    if (period === 'am' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:00`;
  }

  // Indic day-part markers can appear before or after the hour, with or
  // without a clock word: "सुबह 8 बजे", "8 बजे सुबह", "ರಾತ್ರಿ 8 ಗಂಟೆಗೆ".
  const dayPart = 'ಬೆಳಗ್ಗೆ|ಮಧ್ಯಾಹ್ನ|ಸಂಜೆ|ರಾತ್ರಿ|ಸುಬೆಳಗ್ಗೆ|सुबह|प्रातः|सवेरे|दोपहर|शाम|रात|காலை|மதியம்|மாலை';
  const clockUnit = 'ಗಂಟೆ|ಗಂಟೆಗೆ|ಬಜೆ|ಬಜೆ|बजे|बजकर|மணி|மணிக்கு';
  const indicBefore = normalized.match(new RegExp(`(?:${dayPart})\\s*(\\d{1,2})(?::([0-5]\\d))?\\s*(?:${clockUnit})?`, 'i'));
  const indicAfter = normalized.match(new RegExp(`(\\d{1,2})(?::([0-5]\\d))?\\s*(?:${clockUnit})\\s*(?:${dayPart})`, 'i'));
  const indicWordBefore = normalized.match(new RegExp(`(?:${dayPart})\\s*(${indicHourPattern})(?:\\s*(?:${clockUnit}))?`, 'iu'));
  const indicWordAfter = normalized.match(new RegExp(`(${indicHourPattern})\\s*(?:${clockUnit})?\\s*(?:${dayPart})`, 'iu'));
  const indic = indicBefore || indicAfter;
  const indicWord = indicWordBefore || indicWordAfter;
  if (indic || indicWord) {
    let hour = indic
      ? Number(indic[1])
      : (indicWord ? INDIC_HOUR_WORDS[indicWord[1]] : NaN);
    const minute = Number(indic?.[2] || 0);
    const hasPm = /(ಮಧ್ಯಾಹ್ನ|ಸಂಜೆ|ರಾತ್ರಿ|दोपहर|शाम|रात|மதியம்|மாலை)/i.test(normalized);
    const hasAm = /(ಬೆಳಗ್ಗೆ|सुबह|प्रातः|सवेरे|காலை)/i.test(normalized);
    if (hasPm && hour < 12) hour += 12;
    if (hasAm && hour === 12) hour = 0;
    if (hour <= 23 && minute <= 59) return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }

  const indicNumberWords = Object.keys(INDIC_HOUR_WORDS)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join('|');
  const spokenIndic = normalized.match(new RegExp(`(${indicNumberWords})\\s*(?:ಗಂಟೆ|ಗಂಟೆಗೆ|बजे|மணி|மணிக்கு)`, 'i'));
  if (spokenIndic) {
    let hour = INDIC_HOUR_WORDS[spokenIndic[1]];
    const hasPm = /(ಮಧ್ಯಾಹ್ನ|ಸಂಜೆ|ರಾತ್ರಿ|दोपहर|शाम|रात|மதியம்|மாலை)/i.test(normalized);
    const hasAm = /(ಬೆಳಗ್ಗೆ|सुबह|प्रातः|सवेरे|காலை)/i.test(normalized);
    if (hasPm && hour < 12) hour += 12;
    if (hasAm && hour === 12) hour = 0;
    if (!hasPm && !hasAm && hour >= 1 && hour <= 12) return null;
    return `${String(hour).padStart(2, '0')}:00`;
  }

  // English phrases like "by 8" remain usable as a 24-hour hour only when
  // no AM/PM ambiguity exists (8 by itself is handled separately below).
  const byTime = normalized.match(/(?:by|before|at|reach|arrive)\s+(\d{1,2})\b/i);
  if (byTime) {
    const hour = Number(byTime[1]);
    if (hour >= 0 && hour <= 23) return `${String(hour).padStart(2, '0')}:00`;
  }

  return null;
}

function extractAmbiguousTimeHour(text: string): number | null {
  const normalized = normalizeIndicDigits(text).normalize('NFC');
  if (/\b(?:am|pm)\b|a\.?\s*m\.?|p\.?\s*m\.?|ए\s*\.?\s*एम|पी\s*\.?\s*एम|सुबह|प्रातः|सवेरे|दोपहर|शाम|रात|ಬೆಳಗ್ಗೆ|ಮಧ್ಯಾಹ್ನ|ಸಂಜೆ|ರಾತ್ರಿ|காலை|மதியம்|மாலை/i.test(normalized)) return null;
  const digitMatch = normalized.match(/(?:^|[^\d])(1[0-2]|0?[1-9])\s*(?:hours?|hrs?|बजे|बजकर|तक|గంటలకు|గంటలు|ಗಂಟೆ|ಮணி|மணிக்கு)/i);
  if (digitMatch) return Number(digitMatch[1]);
  const wordHours: Record<string, number> = {
    'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12,
    'ಒಂದು': 1, 'ಎರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ಐದು': 5, 'ಆರು': 6, 'ಏಳು': 7, 'ಎಂಟು': 8, 'ಒಂಬತ್ತು': 9, 'ಹತ್ತು': 10, 'ಹನ್ನೊಂದು': 11, 'ಹನ್ನೆರಡು': 12,
    'ஒன்று': 1, 'ஒரு': 1, 'இரண்டு': 2, 'மூன்று': 3, 'நான்கு': 4, 'ஐந்து': 5, 'ஆறு': 6, 'ஏழு': 7, 'எட்டு': 8, 'ஒன்பது': 9, 'பத்து': 10, 'பதினொன்று': 11, 'பன்னிரண்டு': 12,
  };
  const words = Object.keys(wordHours).join('|');
  const wordMatch = normalized.match(new RegExp(`(${words})\\s*(?:बजे|बजकर|तक|மணி|மணிக்கு|ಗಂಟೆ|ಗಂಟೆಗೆ|hours?)`, 'iu'));
  return wordMatch ? wordHours[wordMatch[1]] ?? null : null;
}

function extractArrivalDay(text: string): ArrivalDay {
  const lower = text.toLowerCase();
  if (/day after tomorrow|ಪರನಾಡಿದ್ದು|परसों|நாளை மறுநாள்/.test(lower)) return 'day_after_tomorrow';
  if (/\btomorrow\b|\bkal\b|ನಾಳೆ|कल|நாளை/.test(lower)) return 'tomorrow';
  if (/\btoday\b|ಇಂದು|आज|இன்று/.test(lower)) return 'today';
  return null;
}

interface KnownPlaceMatch {
  value: string;
  index: number;
  length: number;
}

function findKnownPlaceMatches(text: string): KnownPlaceMatch[] {
  const lower = text.toLowerCase().normalize('NFC');
  const candidates: KnownPlaceMatch[] = [];
  for (const [key, value] of Object.entries(DEST_MAP)) {
    const normalizedKey = key.toLowerCase().normalize('NFC');
    let fromIndex = 0;
    while (true) {
      const index = lower.indexOf(normalizedKey, fromIndex);
      if (index < 0) break;
      candidates.push({ value, index, length: normalizedKey.length });
      fromIndex = index + normalizedKey.length;
    }
  }

  // Prefer the longest alias at a given location, then discard aliases that
  // are merely substrings of a longer place name (e.g. "airport").
  candidates.sort((a, b) => a.index - b.index || b.length - a.length);
  const selected: KnownPlaceMatch[] = [];
  for (const candidate of candidates) {
    const overlaps = selected.some(item =>
      candidate.index < item.index + item.length && item.index < candidate.index + candidate.length
    );
    if (!overlaps) selected.push(candidate);
  }
  return selected.sort((a, b) => a.index - b.index);
}

function findKnownPlace(text: string): string | null {
  return findKnownPlaceMatches(text)[0]?.value ?? null;
}

// The speech recognizer may return Indic connectors either in native script
// or as Latin transliteration (e.g. 'Koramangala se Bangalore Airport').
const ORIGIN_FROM_MARKER = /^\s*(?:(?:से|ನಿಂದ|ಇಂದ|இருந்து)\s*|(?:se|ninda|inda|irunthu|ilirunthu)\b\s*)/iu;

function findIndicOriginMatch(text: string, matches: KnownPlaceMatch[]): KnownPlaceMatch | null {
  for (const match of matches) {
    const afterPlace = text.slice(match.index + match.length);
    if (ORIGIN_FROM_MARKER.test(afterPlace)) return match;
  }
  return null;
}

function hasExplicitOriginCue(text: string): boolean {
  const english = /\b(?:from|starting (?:at|in)|leaving from)\s+/i.test(text);
  const indicOrRomanized = /\S.{0,60}\s+(?:से|ನಿಂದ|ಇಂದ|இருந்து|se|ninda|inda|irunthu|ilirunthu)\s+\S/iu.test(text);
  // A recognised locality immediately followed by a 'from' marker is the
  // strongest signal; this also covers speech transcripts that mix scripts.
  const knownPlaceFrom = findKnownPlaceMatches(text).some(match =>
    ORIGIN_FROM_MARKER.test(text.slice(match.index + match.length))
  );
  return english || indicOrRomanized || knownPlaceFrom;
}

function extractOrigin(text: string): string | null {
  const englishMatch = text.match(/\b(?:from|starting (?:at|in)|leaving from)\s+(.+?)(?=\s+(?:to|toward|by|before|at|tomorrow|today|under|within)\b|[,?.!]|$)/i);
  if (englishMatch?.[1]) {
    const placeText = englishMatch[1].trim();
    return findKnownPlace(placeText) ?? placeText.replace(/\s+/g, ' ').replace(/\b\w/g, character => character.toUpperCase());
  }

  // Hindi/Kannada/Tamil construction: "Koramangala से Bengaluru Airport",
  // "ಕೋರಮಂಗಲದಿಂದ ...", or "கொரமங்கலாவிலிருந்து ...". Resolve only known
  // place aliases here; an unrecognised ASR phrase is handled as an explicit,
  // but uncertain, origin so GPS cannot silently replace what the user said.
  const matches = findKnownPlaceMatches(text);
  const indicOrigin = findIndicOriginMatch(text, matches);
  if (indicOrigin) return indicOrigin.value;

  // Preserve an explicitly spoken origin even if ASR slightly misspells the
  // locality. The API will ask the user to confirm it instead of falling back
  // to GPS. This branch intentionally returns a normalized label only when a
  // place is adjacent to a recognized Indic/romanized 'from' marker.
  const romanized = text.match(/(?:mujhe|main|mai|I|we)?\s*([a-z][a-z .'-]{2,40}?)\s+(?:se|ninda|inda|irunthu)\s+(?:jaana|jana|travel|go|head|airport|station|bus|railway)\b/i);
  if (romanized?.[1]) {
    const candidate = romanized[1].trim();
    return findKnownPlace(candidate) ?? candidate.replace(/\s+/g, ' ').replace(/\b\w/g, character => character.toUpperCase());
  }
  return null;
}

function extractDestination(text: string): string | null {
  const lower = text.toLowerCase().normalize('NFC');
  const placeMatches = findKnownPlaceMatches(text);

  // Resolve Indic origin → destination pairs first. This is essential for
  // code-switched speech such as "मुझे कोरमंगला से बेंगलोर एयरपोर्ट जाना है".
  const indicOrigin = findIndicOriginMatch(text, placeMatches);
  if (indicOrigin) {
    const afterOrigin = text.slice(indicOrigin.index + indicOrigin.length);
    const marker = ORIGIN_FROM_MARKER.exec(afterOrigin);
    if (marker) {
      const destinationStart = indicOrigin.index + indicOrigin.length + marker[0].length;
      const nextPlace = placeMatches.find(match => match.index >= destinationStart);
      if (nextPlace) return nextPlace.value;
    }
  }

  // English "from A to B" and "going to B" construction.
  // Exclude the recognised origin from destination candidates. Also evaluate
  // cues from left to right: a later time clause such as "and reach by 8 AM"
  // must not overwrite the earlier destination cue in "go to Bangalore airport".
  // A bare "reach by 8" has no place after it and is ignored automatically.
  const knownOrigin = extractOrigin(text);
  const destinationMatches = placeMatches.filter(match => match.value !== knownOrigin);
  const cuePattern = /\b(?:to|reach|heading to|going to|travel to|destination is|drop(?: me)? (?:to|at))\b/gi;
  for (const cue of lower.matchAll(cuePattern)) {
    const cueIndex = cue.index ?? -1;
    const cueEnd = cueIndex + cue[0].length;
    const candidate = destinationMatches
      .filter(match => match.index >= cueEnd)
      .sort((a, b) => a.index - b.index || b.length - a.length)[0];
    if (candidate) return candidate.value;
  }

  // If the user supplied a recognised origin and exactly one other known place,
  // that other place is the destination even when speech omits "to".
  if (knownOrigin && destinationMatches.length === 1) return destinationMatches[0].value;

  // If an origin is explicitly stated but no second place was recognised,
  // do not accidentally reuse the origin as the destination.
  const englishOrigin = /\b(?:from|starting (?:at|in)|leaving from)\s+/i.test(text);
  if (englishOrigin || indicOrigin) return null;

  // A single recognised place without an origin cue is the destination.
  if (placeMatches.length === 1) return placeMatches[0].value;
  // With multiple places and no explicit cue, the last recognised place is
  // usually the destination in natural-language requests.
  if (placeMatches.length > 1) return placeMatches[placeMatches.length - 1].value;

  const patterns = [
    /(?:need to get to|want to go to|go to|going to|travel to|heading to|destination is|reach|drop (?:me )?(?:to|at)|to(?!\s+(?:reach|go|travel|head)\b))\s+([a-z][a-z\s-]{1,35}?)(?=\s+(?:by|before|at|tomorrow|today|with|under|within|on a budget|from)\b|[,?.!]|$)/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1].trim().replace(/\s+/g, ' ');
  }
  return null;
}

function extractPriority(text: string): Priority {
  const lower = text.toLowerCase();
  if (/cheap|afford|low.cost|less.money|save|economical|inexpensive|lowest.price|budget.option|budget-friendly|सस्ता|किफायती|कम खर्च|ಅಗ್ಗ|ಕಡಿಮೆ ಖರ್ಚು|ಮಿತವ್ಯಯ|மலிவான|குறைந்த செலவு|சிக்கனமான/.test(lower)) return 'cheapest';
  if (/fast|quick|urgent|hurry|rush|shortest.time|less.time|तेज़|जल्दी|कम समय|ಬೇಗ|ವೇಗವಾಗಿ|ಕಡಿಮೆ ಸಮಯ|விரைவாக|சீக்கிரம்|குறைந்த நேரம்/.test(lower)) return 'fastest';
  if (/walk|walking|less.walk|minimum.walk|no.walk|avoid walking|कम चलना|पैदल कम|ಕಡಿಮೆ ನಡೆಯ|ಕಡಿಮೆ ನಡಿಗೆ|நடக்க வேண்டாம்|குறைவாக நடக்க/.test(lower)) return 'least_walking';
  if (/best|value|balance|recommend|convenient|comfortable|सबसे अच्छा|ಉತ್ತಮ|ಅನುಕೂಲ|சிறந்த|வசதியான/.test(lower)) return 'best_value';
  return null;
}

function extractFollowUp(text: string): FollowUp {
  const lower = text.toLowerCase();
  if (/cheaper|less.expens|more.afford|save.money|सस्ता|किफायती|कम खर्च|कम पैसे|ಅಗ್ಗ|ಕಡಿಮೆ ಖರ್ಚು|குறைந்த செலவு|மலிவான|சிக்கனமான/.test(lower)) return 'cheaper';
  if (/faster|quicker|less.time|shorter|speed|तेज़|जल्दी|कम समय|ಬೇಗ|ವೇಗವಾಗಿ|ಕಡಿಮೆ ಸಮಯ|விரைவாக|சீக்கிரம்|குறைந்த நேரம்/.test(lower)) return 'faster';
  if (/less.walk|walking|no.walk|minimum.walk|avoid walking|कम चलना|पैदल कम|ಕಡಿಮೆ ನಡೆಯ|ಕಡಿಮೆ ನಡಿಗೆ|நடக்க வேண்டாம்|குறைவாக நடக்க/.test(lower)) return 'less_walking';
  if (/\b(bus|bmtc)\b/.test(lower) || /ಬಸ್|बस|பேருந்து/.test(lower)) return 'show_bus';
  if (/\b(metro|namma)\b/.test(lower) || /ಮೆಟ್ರೋ|मेट्रो|மெட்ரோ/.test(lower)) return 'show_metro';
  if (/\b(cab|uber|ola|taxi)\b/.test(lower) || /कैब|टैक्सी|ಟ್ಯಾಕ್ಸಿ|கார்|டாக்ஸி/.test(lower)) return 'show_cab';
  return null;
}

function getConfidence(destination: string | null, budget: number | null, deadline: string | null): ParsedIntent['confidence'] {
  if (destination && (budget !== null || deadline !== null)) return 'high';
  if (destination) return 'medium';
  return 'low';
}

export function parseIntent(text: string): ParsedIntent {
  const destination = extractDestination(text);
  const origin = extractOrigin(text);
  const originMentioned = hasExplicitOriginCue(text);
  const budget = extractBudget(text);
  const arrivalDeadline = extractTime(text);
  const ambiguousTimeHour = arrivalDeadline ? null : extractAmbiguousTimeHour(text);
  const arrivalDay = extractArrivalDay(text);
  const priority = extractPriority(text);
  const followUp = extractFollowUp(text);
  const missingFields: string[] = [];

  if (!origin) missingFields.push('origin');
  if (!destination) missingFields.push('destination');
  if (!arrivalDeadline) missingFields.push('arrival_time');

  return {
    destination,
    origin,
    originMentioned,
    budget,
    arrivalDeadline,
    ambiguousTimeHour,
    arrivalDay,
    priority,
    followUp,
    missingFields,
    confidence: getConfidence(destination, budget, arrivalDeadline),
    raw: text,
  };
}

const FOLLOW_UP_PRIORITY: Partial<Record<Exclude<FollowUp, null>, Exclude<Priority, null>>> = {
  cheaper: 'cheapest',
  faster: 'fastest',
  less_walking: 'least_walking',
};

function resolveAmbiguousHour(hour: number | null | undefined, text: string): string | null {
  if (hour == null) return null;
  const lower = text.toLowerCase();
  const saysPm = /\bpm\b|afternoon|evening|night|दोपहर|शाम|रात|ಮಧ್ಯಾಹ್ನ|ಸಂಜೆ|ರಾತ್ರಿ|மதியம்|மாலை/i.test(lower);
  const saysAm = /\bam\b|morning|सुबह|ಬೆಳಗ್ಗೆ|காலை/i.test(lower);
  if (!saysPm && !saysAm) return null;
  let resolved = hour % 12;
  if (saysPm) resolved += 12;
  return `${String(resolved).padStart(2, '0')}:00`;
}

/** Merge a new utterance into the active journey without dropping earlier constraints. */
export function mergeIntent(
  previous: ParsedIntent | null | undefined,
  incoming: ParsedIntent,
  defaultOrigin: string | null = null,
): ParsedIntent {
  // If the previous turn explicitly mentioned an origin but ASR could not
  // resolve it, a short place-only answer is treated as the origin (not as a
  // replacement destination). This makes "Koramangala" a valid clarification.
  const clarifiedOriginFromPlace = Boolean(
    previous?.originMentioned && !previous.origin && previous.destination && incoming.destination && !incoming.originMentioned
  ) ? incoming.destination : null;
  const destination = clarifiedOriginFromPlace
    ? previous?.destination ?? null
    : incoming.destination ?? previous?.destination ?? null;
  const budget = incoming.budget ?? previous?.budget ?? null;
  const resolvedPendingTime = incoming.arrivalDeadline ?? resolveAmbiguousHour(previous?.ambiguousTimeHour, incoming.raw);
  const arrivalDeadline = resolvedPendingTime ?? previous?.arrivalDeadline ?? null;
  const ambiguousTimeHour = arrivalDeadline !== null
    ? null
    : incoming.ambiguousTimeHour ?? previous?.ambiguousTimeHour ?? null;
  const arrivalDay = incoming.arrivalDay ?? previous?.arrivalDay ?? null;
  const priority = incoming.priority
    ?? (incoming.followUp ? FOLLOW_UP_PRIORITY[incoming.followUp] ?? null : null)
    ?? (incoming.destination ? 'best_value' : previous?.priority ?? 'best_value');
  const resolvedOrigin = incoming.origin
    ?? clarifiedOriginFromPlace
    ?? (incoming.originMentioned || (previous?.originMentioned && !previous.origin)
      ? null
      : previous?.origin ?? defaultOrigin);
  const missingFields: string[] = [];
  if (!resolvedOrigin) missingFields.push('origin');
  if (!destination) missingFields.push('destination');
  if (!arrivalDeadline) missingFields.push('arrival_time');

  return {
    destination,
    origin: resolvedOrigin,
    originMentioned: Boolean(incoming.originMentioned || previous?.originMentioned || clarifiedOriginFromPlace),
    budget,
    arrivalDeadline,
    ambiguousTimeHour,
    arrivalDay,
    priority,
    followUp: incoming.followUp,
    missingFields,
    confidence: getConfidence(destination, budget, arrivalDeadline),
    raw: incoming.raw,
  };
}

function responseLocale(language: string, text = ''): 'hi' | 'kn' | 'ta' | 'en' {
  // Prefer the script of the recognised utterance when it is unambiguous.
  if (/[\u0900-\u097F]/u.test(text)) return 'hi';
  if (/[\u0C80-\u0CFF]/u.test(text)) return 'kn';
  if (/[\u0B80-\u0BFF]/u.test(text)) return 'ta';
  const normalized = (language || 'en-IN').toLowerCase();
  if (normalized.startsWith('hi')) return 'hi';
  if (normalized.startsWith('kn')) return 'kn';
  if (normalized.startsWith('ta')) return 'ta';
  return 'en';
}

/** Generate a short clarification or recommendation in the selected voice language. */
export function generateResponse(
  intent: ParsedIntent,
  routeCount: number,
  language = 'en-IN',
): string {
  const locale = responseLocale(language, intent.raw || '');
  const raw = intent.raw || '';
  const mentionsStation = /station|railway|स्टेशन|रेलवे|ನಿಲ್ದಾಣ|ರೈಲು ನಿಲ್ದಾಣ|நிலையம்|ரயில் நிலையம்|స్టేషన్|రైల్వే స్టేషన్|സ്റ്റേഷൻ|റെയിൽവേ സ്റ്റേഷൻ/i.test(raw);
  const budgetNote = intent.budget !== null
    ? ({
        en: `I noted your budget of ₹${intent.budget}.`,
        hi: `मैंने आपका ₹${intent.budget} का बजट नोट कर लिया है।`,
        kn: `ನಿಮ್ಮ ₹${intent.budget} ಬಜೆಟ್ ಅನ್ನು ಗಮನಿಸಿದ್ದೇನೆ.`,
        ta: `உங்கள் ₹${intent.budget} பட்ஜெட்டை பதிவு செய்துள்ளேன்.`,
      } as const)[locale]
    : '';

  if (!intent.origin) {
    if (intent.originMentioned) {
      return ({
        en: 'I heard that you specified a starting point, but I could not identify the place. Please repeat the starting area or say it in English.',
        hi: 'आपने शुरुआती जगह बताई है, लेकिन मैं उसका नाम साफ़ नहीं समझ पाया। कृपया शुरुआती जगह का नाम दोबारा बताएं।',
        kn: 'ನೀವು ಪ್ರಾರಂಭದ ಸ್ಥಳವನ್ನು ಹೇಳಿದ್ದೀರಿ, ಆದರೆ ಸ್ಥಳದ ಹೆಸರನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಗುರುತಿಸಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಪ್ರಾರಂಭದ ಸ್ಥಳವನ್ನು ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ.',
        ta: 'நீங்கள் தொடக்க இடத்தைக் குறிப்பிட்டீர்கள், ஆனால் அந்த இடத்தின் பெயரைத் தெளிவாகப் புரிந்துகொள்ள முடியவில்லை. தொடக்க இடத்தை மீண்டும் சொல்லுங்கள்.',
      } as const)[locale];
    }
    return ({
      en: 'I could not access your starting location. Allow location access or tell me your starting area, then I can plan the journey.',
      hi: 'मैं आपका शुरुआती स्थान नहीं देख पा रहा हूँ। कृपया लोकेशन की अनुमति दें या अपना शुरुआती क्षेत्र बताएं।',
      kn: 'ನಿಮ್ಮ ಪ್ರಾರಂಭದ ಸ್ಥಳವನ್ನು ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ಥಳ ಅನುಮತಿಸಿ ಅಥವಾ ಪ್ರಾರಂಭದ ಪ್ರದೇಶವನ್ನು ತಿಳಿಸಿ.',
      ta: 'உங்கள் தொடக்க இடத்தைப் பெற முடியவில்லை. இருப்பிட அனுமதி அளிக்கவும் அல்லது தொடக்கப் பகுதியைச் சொல்லுங்கள்.',
    } as const)[locale];
  }

  if (!intent.destination) {
    if (mentionsStation) {
      const stationQuestion = ({
        en: 'Which station would you like to go to? Please tell me its name.',
        hi: 'आप किस स्टेशन जाना चाहते हैं? कृपया स्टेशन का नाम बताएं।',
        kn: 'ನೀವು ಯಾವ ನಿಲ್ದಾಣಕ್ಕೆ ಹೋಗಲು ಬಯಸುತ್ತೀರಿ? ದಯವಿಟ್ಟು ನಿಲ್ದಾಣದ ಹೆಸರನ್ನು ತಿಳಿಸಿ.',
        ta: 'நீங்கள் எந்த நிலையத்திற்குச் செல்ல விரும்புகிறீர்கள்? நிலையத்தின் பெயரைச் சொல்லுங்கள்.',
      } as const)[locale];
      // Ask for the destination first. Once it is supplied, the next turn can
      // clarify an ambiguous deadline without overwhelming the voice interaction.
      return [stationQuestion, budgetNote].filter(Boolean).join(' ');
    }

    return ({
      en: `Where would you like to go? You can say a destination, station or landmark.${budgetNote ? ` ${budgetNote}` : ''}`,
      hi: `आप कहाँ जाना चाहते हैं? कृपया जगह, स्टेशन या लैंडमार्क का नाम बताएं।${budgetNote ? ` ${budgetNote}` : ''}`,
      kn: `ನೀವು ಎಲ್ಲಿಗೆ ಹೋಗಲು ಬಯಸುತ್ತೀರಿ? ದಯವಿಟ್ಟು ಸ್ಥಳ, ನಿಲ್ದಾಣ ಅಥವಾ ಗುರುತಿನ ಸ್ಥಳದ ಹೆಸರನ್ನು ತಿಳಿಸಿ.${budgetNote ? ` ${budgetNote}` : ''}`,
      ta: `நீங்கள் எங்கு செல்ல விரும்புகிறீர்கள்? இடம், நிலையம் அல்லது அடையாள இடத்தின் பெயரைச் சொல்லுங்கள்.${budgetNote ? ` ${budgetNote}` : ''}`,
    } as const)[locale];
  }

  if (!intent.arrivalDeadline) {
    if (intent.ambiguousTimeHour !== null) {
      const hour = intent.ambiguousTimeHour;
      return ({
        en: `You mentioned ${hour} o’clock. Do you mean ${hour} AM or ${hour} PM?`,
        hi: `आपने ${hour} बजे कहा है। क्या आपका मतलब सुबह ${hour} बजे है या शाम ${hour} बजे?`,
        kn: `ನೀವು ${hour} ಗಂಟೆ ಎಂದಿದ್ದೀರಿ. ಬೆಳಿಗ್ಗೆ ${hour} ಗಂಟೆಯೇ ಅಥವಾ ಸಂಜೆ ${hour} ಗಂಟೆಯೇ?`,
        ta: `நீங்கள் ${hour} மணி என்று கூறினீர்கள். காலை ${hour} மணியா அல்லது மாலை ${hour} மணியா?`,
      } as const)[locale];
    }
    return ({
      en: 'What time do you need to arrive? For example, you can say “by 8 AM tomorrow”.',
      hi: 'आपको कितने बजे तक पहुँचना है? उदाहरण के लिए, “कल सुबह 8 बजे तक” कह सकते हैं।',
      kn: 'ನೀವು ಎಷ್ಟು ಗಂಟೆಗೆ ತಲುಪಬೇಕು? ಉದಾಹರಣೆಗೆ, “ನಾಳೆ ಬೆಳಿಗ್ಗೆ 8 ಗಂಟೆಯೊಳಗೆ” ಎಂದು ಹೇಳಬಹುದು.',
      ta: 'நீங்கள் எத்தனை மணிக்குள் சேர வேண்டும்? உதாரணமாக, “நாளை காலை 8 மணிக்குள்” என்று சொல்லலாம்.',
    } as const)[locale];
  }

  const mentionsBudget = /\bbudget\b|बजट|ರೂಪಾಯಿ|ಬಜೆಟ್|பட்ஜெட்|ரூபாய்/i.test(raw);
  if (mentionsBudget && intent.budget === null) {
    return ({
      en: 'I heard that you have a budget, but I could not catch the amount. How many rupees should I keep as your limit?',
      hi: 'आपने बजट बताया है, लेकिन रकम साफ़ सुनाई नहीं दी। आपका बजट कितने रुपये है? उदाहरण के लिए, सात सौ रुपये कह सकते हैं।',
      kn: 'ನೀವು ಬಜೆಟ್ ಹೇಳಿದ್ದೀರಿ, ಆದರೆ ಮೊತ್ತ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ನಿಮ್ಮ ಗರಿಷ್ಠ ಬಜೆಟ್ ಎಷ್ಟು ರೂಪಾಯಿ?',
      ta: 'நீங்கள் பட்ஜெட்டைச் சொன்னீர்கள், ஆனால் தொகை தெளிவாகக் கேட்கவில்லை. உங்கள் அதிகபட்ச பட்ஜெட் எத்தனை ரூபாய்?',
    } as const)[locale];
  }

  if (routeCount === 0) {
    if (intent.followUp === 'cheaper') return ({
      en: 'I could not find a route cheaper than your current selection. You can try another transport preference.',
      hi: 'आपके चुने हुए विकल्प से सस्ता रास्ता नहीं मिला। आप दूसरी यात्रा प्राथमिकता आज़मा सकते हैं।',
      kn: 'ನೀವು ಆಯ್ಕೆ ಮಾಡಿದ ಮಾರ್ಗಕ್ಕಿಂತ ಕಡಿಮೆ ವೆಚ್ಚದ ಮಾರ್ಗ ಸಿಗಲಿಲ್ಲ. ಬೇರೆ ಆದ್ಯತೆಯನ್ನು ಪ್ರಯತ್ನಿಸಿ.',
      ta: 'தற்போதைய தேர்வை விட மலிவான வழி கிடைக்கவில்லை. வேறு பயண விருப்பத்தை முயற்சிக்கவும்.',
    } as const)[locale];
    if (intent.followUp === 'faster') return ({
      en: 'I could not find a faster option than your current selection.',
      hi: 'आपके मौजूदा विकल्प से तेज़ रास्ता नहीं मिला।',
      kn: 'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಆಯ್ಕೆಗಿಂತ ವೇಗವಾದ ಮಾರ್ಗ ಸಿಗಲಿಲ್ಲ.',
      ta: 'தற்போதைய தேர்வை விட விரைவான வழி கிடைக்கவில்லை.',
    } as const)[locale];
    if (intent.budget !== null) return ({
      en: `I could not find a listed route within your ₹${intent.budget} budget. Try increasing the budget or changing your preferences.`,
      hi: `₹${intent.budget} के बजट में कोई उपलब्ध डेमो रास्ता नहीं मिला। बजट या यात्रा प्राथमिकता बदलकर देखें।`,
      kn: `₹${intent.budget} ಬಜೆಟ್‌ನೊಳಗೆ ಡೆಮೋ ಮಾರ್ಗ ಸಿಗಲಿಲ್ಲ. ಬಜೆಟ್ ಅಥವಾ ಪ್ರಯಾಣದ ಆದ್ಯತೆಯನ್ನು ಬದಲಿಸಿ ಪ್ರಯತ್ನಿಸಿ.`,
      ta: `₹${intent.budget} பட்ஜெட்டிற்குள் வழி கிடைக்கவில்லை. பட்ஜெட் அல்லது பயண விருப்பத்தை மாற்றிப் பாருங்கள்.`,
    } as const)[locale];
    return ({
      en: 'I could not find a matching route in the current Bengaluru demo dataset.',
      hi: 'मौजूदा बेंगलुरु डेमो डेटा में इस यात्रा के लिए रास्ता नहीं मिला।',
      kn: 'ಪ್ರಸ್ತುತ ಬೆಂಗಳೂರು ಡೆಮೋ ಡೇಟಾದಲ್ಲಿ ಹೊಂದಾಣಿಕೆಯ ಮಾರ್ಗ ಸಿಗಲಿಲ್ಲ.',
      ta: 'தற்போதைய பெங்களூரு டெமோ தரவில் பொருத்தமான வழி கிடைக்கவில்லை.',
    } as const)[locale];
  }

  if (intent.followUp === 'cheaper') return ({
    en: `I found ${routeCount} lower-cost option${routeCount === 1 ? '' : 's'} than your current selection, sorted by fare.`,
    hi: `आपके चुने हुए विकल्प से सस्ते ${routeCount} विकल्प मिले हैं। इन्हें किराए के अनुसार क्रम में रखा है।`,
    kn: `ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಆಯ್ಕೆಗಿಂತ ಕಡಿಮೆ ವೆಚ್ಚದ ${routeCount} ಆಯ್ಕೆಗಳು ಸಿಕ್ಕಿವೆ. ದರದ ಪ್ರಕಾರ ವಿಂಗಡಿಸಲಾಗಿದೆ.`,
    ta: `உங்கள் தற்போதைய தேர்வை விட குறைந்த செலவிலான ${routeCount} விருப்பங்கள் கிடைத்துள்ளன. கட்டணத்தின் அடிப்படையில் வரிசைப்படுத்தப்பட்டுள்ளன.`,
  } as const)[locale];
  if (intent.followUp === 'faster') return ({
    en: `I found ${routeCount} faster option${routeCount === 1 ? '' : 's'}, sorted by journey time.`,
    hi: `${routeCount} तेज़ विकल्प मिले हैं। इन्हें यात्रा के समय के अनुसार क्रम में रखा है।`,
    kn: `${routeCount} ವೇಗವಾದ ಆಯ್ಕೆಗಳು ಸಿಕ್ಕಿವೆ. ಪ್ರಯಾಣದ ಸಮಯದ ಪ್ರಕಾರ ವಿಂಗಡಿಸಲಾಗಿದೆ.`,
    ta: `${routeCount} விரைவான விருப்பங்கள் கிடைத்துள்ளன. பயண நேரத்தின் அடிப்படையில் வரிசைப்படுத்தப்பட்டுள்ளன.`,
  } as const)[locale];
  if (intent.followUp === 'less_walking') return ({
    en: 'I have ranked the available options from least to most walking. The first option has the shortest walk.',
    hi: 'मैंने उपलब्ध रास्तों को कम पैदल चलने से अधिक पैदल चलने के क्रम में रखा है। पहले विकल्प में सबसे कम पैदल चलना होगा।',
    kn: 'ಲಭ್ಯವಿರುವ ಮಾರ್ಗಗಳನ್ನು ಕಡಿಮೆ ನಡಿಗೆಯಿಂದ ಹೆಚ್ಚು ನಡಿಗೆಯ ಕ್ರಮದಲ್ಲಿ ಜೋಡಿಸಿದ್ದೇನೆ. ಮೊದಲ ಆಯ್ಕೆಯಲ್ಲಿ ಕಡಿಮೆ ನಡೆಯಬೇಕು.',
    ta: 'குறைந்த நடைப்பயணத்திலிருந்து அதிக நடைப்பயணம் வரை வழிகளை வரிசைப்படுத்தியுள்ளேன். முதல் விருப்பத்தில் நடக்க வேண்டிய தூரம் மிகக் குறைவு.',
  } as const)[locale];

  const formattedTime = intent.arrivalDeadline ? (() => {
    const [hour, minute] = intent.arrivalDeadline!.split(':').map(Number);
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${String(minute).padStart(2, '0')} ${period}`;
  })() : '';
  if (locale === 'hi') return `मुझे ${intent.destination} जाने के ${routeCount} विकल्प मिले हैं। ${intent.budget !== null ? `₹${intent.budget} के बजट के भीतर। ` : ''}${formattedTime ? `${formattedTime} तक पहुँचने के लिए।` : ''}`;
  if (locale === 'kn') return `${intent.destination} ತಲುಪಲು ${routeCount} ಆಯ್ಕೆಗಳು ಸಿಕ್ಕಿವೆ. ${intent.budget !== null ? `₹${intent.budget} ಬಜೆಟ್‌ನೊಳಗೆ. ` : ''}${formattedTime ? `${formattedTime} ಒಳಗೆ ತಲುಪಲು.` : ''}`;
  if (locale === 'ta') return `${intent.destination} செல்ல ${routeCount} வழிகள் கிடைத்துள்ளன. ${intent.budget !== null ? `₹${intent.budget} பட்ஜெட்டிற்குள். ` : ''}${formattedTime ? `${formattedTime} மணிக்குள் சேரலாம்.` : ''}`;

  const parts = [`I found ${routeCount} ways to reach ${intent.destination}.`];
  if (intent.budget !== null) parts.push(`Showing options within your ₹${intent.budget} budget.`);
  if (formattedTime) parts.push(`Planned to arrive by ${formattedTime}${intent.arrivalDay ? ` ${intent.arrivalDay.replace(/_/g, ' ')}` : ''}.`);
  return parts.join(' ');
}
