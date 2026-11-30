'use client';
import { useEffect, useRef, useCallback } from 'react';
import { useTripStore } from '@/store/tripStore';
import { parseIntent } from '@/lib/intentParser';

// Type declarations for Web Speech API (not in default TS lib)
interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}
interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}
interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}
interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}
interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

/**
 * Pick the speech-recognition alternative that preserves the most useful
 * journey details. Hindi and code-switched Hindi/English ASR sometimes puts
 * the destination in one alternative and the deadline (e.g. "8 AM") in
 * another. Choosing alternative [0] blindly can discard that information.
 */
function scoreTranscriptCandidate(text: string, confidence: number): number {
  const parsed = parseIntent(text);
  let score = 0;
  if (parsed.originMentioned) score += 7;
  if (parsed.origin) score += 5;
  if (parsed.destination) score += 12;
  if (parsed.arrivalDeadline) score += 14;
  else if (parsed.ambiguousTimeHour !== null) score += 7;
  if (parsed.arrivalDay) score += 3;
  if (parsed.budget !== null) score += 8;
  if (parsed.priority) score += 1;
  // A small confidence tie-breaker keeps a more reliable ASR result when
  // two candidates contain the same amount of journey information.
  score += Math.max(0, Math.min(1, confidence)) * 0.5;
  return score;
}

function selectBestTranscript(results: SpeechRecognitionResultList): string {
  type Candidate = { text: string; confidence: number };
  let beam: Candidate[] = [{ text: '', confidence: 0 }];

  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const alternatives: Candidate[] = [];
    for (let j = 0; j < result.length; j++) {
      const alternative = result.item(j);
      const segment = alternative?.transcript?.trim();
      if (segment) alternatives.push({ text: segment, confidence: alternative.confidence || 0 });
    }
    if (!alternatives.length) continue;

    const expanded = beam.flatMap(prefix => alternatives.map(alternative => ({
      text: [prefix.text, alternative.text].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(),
      confidence: (prefix.confidence + alternative.confidence) / 2,
    })));

    // Keep a bounded beam to avoid combinatorial growth with long utterances.
    expanded.sort((a, b) => scoreTranscriptCandidate(b.text, b.confidence) - scoreTranscriptCandidate(a.text, a.confidence));
    beam = expanded.slice(0, 20);
  }

  return beam[0]?.text.trim() ?? '';
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEvent) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEvent) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export function useVoice() {
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const { voiceState, setVoiceState, setTranscript, setMicError, language } = useTripStore();

  const isSupported =
    typeof window !== 'undefined' &&
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in (window as any));

  const startListening = useCallback((recognitionLanguage = language) => {
    if (!isSupported) {
      setMicError('Speech recognition is not supported in this browser. Please use Chrome on Android or desktop, or type your destination below.');
      setVoiceState('error');
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition: SpeechRecognitionInstance = new SR();
    recognitionRef.current = recognition;

    recognition.lang = recognitionLanguage || language;
    recognition.continuous = false;
    recognition.interimResults = true;
    // Ask the browser for alternatives: Hindi/code-switched speech can lose
    // English time markers (AM/PM) in its first transcript hypothesis.
    recognition.maxAlternatives = 5;

    recognition.onstart = () => {
      setVoiceState('listening');
      setMicError(null);
      setTranscript('');
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      // Rebuild the complete utterance and score all browser-provided
      // alternatives against VoiceTrip's parser. This is especially useful
      // for Hindi + English requests where one hypothesis may omit "8 AM"
      // while another retains the time, budget or destination.
      const completeTranscript = selectBestTranscript(event.results);
      if (completeTranscript) setTranscript(completeTranscript);
    };

    recognition.onend = () => {
      // Use store directly to check current state
      const currentState = useTripStore.getState().voiceState;
      if (currentState === 'listening') {
        setVoiceState('processing');
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const msgs: Record<string, string> = {
        'not-allowed': 'Microphone permission denied. Please allow mic access and try again.',
        'no-speech': 'No speech detected. Please speak clearly and try again.',
        'audio-capture': 'No microphone found. Please check your device.',
        'network': 'Network error during speech recognition.',
        'aborted': '',
      };
      const msg = msgs[event.error] ?? `Recognition error: ${event.error}`;
      if (msg) {
        setMicError(msg);
        setVoiceState('error');
      }
    };

    try {
      recognition.start();
    } catch {
      setMicError('Could not start microphone. Please check permissions.');
      setVoiceState('error');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSupported, language]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const speak = useCallback((text: string, onEnd?: () => void, speechLanguage = language) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceState('idle');
      onEnd?.();
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = speechLanguage || language;
    utter.rate = 0.95;
    utter.pitch = 1.0;

    // Prefer a matching Indic voice when the browser has one installed.
    const voices = synth.getVoices();
    const wanted = (speechLanguage || language).toLowerCase();
    const base = wanted.split('-')[0];
    utter.voice = voices.find(voice => voice.lang.toLowerCase() === wanted)
      ?? voices.find(voice => voice.lang.toLowerCase().startsWith(`${base}-`))
      ?? null;

    let completed = false;
    const finish = () => {
      if (completed) return;
      completed = true;
      setVoiceState('idle');
      onEnd?.();
    };
    utter.onstart = () => setVoiceState('speaking');
    utter.onend = finish;
    utter.onerror = finish;
    synth.speak(utter);
  }, [language, setVoiceState]);

  const cancelSpeech = useCallback(() => {
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
    setVoiceState('idle');
  }, [setVoiceState]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
    };
  }, []);

  return { startListening, stopListening, speak, cancelSpeech, isSupported };
}
