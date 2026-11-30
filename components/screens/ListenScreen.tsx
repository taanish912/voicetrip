'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useTripStore } from '@/store/tripStore';
import { useVoice } from '@/lib/useVoice';
import { generateResponse } from '@/lib/intentParser';
import { detectResponseLanguage, getVoiceUiCopy } from '@/lib/languages';
import { DEFAULT_JOURNEYS, sortJourneys, withArrivalDeadline } from '@/lib/journeys';
import Waveform from '@/components/Waveform';
import MicIcon from '@/components/MicIcon';

const STATE_COLORS = {
  idle: { btnBg: '#1C1C1E', btnColor: '#8E8E93' },
  listening: { btnBg: '#67E8F9', btnColor: '#000000' },
  processing: { btnBg: '#2C2C2E', btnColor: '#8E8E93' },
  responding: { btnBg: '#007AFF', btnColor: '#ffffff' },
  speaking: { btnBg: '#67E8F9', btnColor: '#000000' },
  error: { btnBg: '#FF453A', btnColor: '#ffffff' },
};

export default function ListenScreen() {
  const {
    setScreen, voiceState, setVoiceState,
    transcript, setTranscript,
    aiMessage, setAiMessage,
    micError, setMicError,
    intent, setIntent, setJourneys, setSortKey,
    origin, originSource, originCoordinates, setOrigin, selectedJourneyId, selectJourney, addTurn, conversationTurns, language,
  } = useTripStore();
  const { startListening, stopListening, speak, cancelSpeech, isSupported } = useVoice();
  const [textInput, setTextInput] = useState('');
  // Keep the first server and browser render identical; detect support after hydration.
  const [showText, setShowText] = useState(false);
  const processingRef = useRef(false);
  const clarificationListenTimerRef = useRef<number | null>(null);

  const copy = getVoiceUiCopy(language);
  const STATE_CONFIG = {
    idle: { label: copy.ready, hint: copy.tapToSpeak, ...STATE_COLORS.idle },
    listening: { label: copy.listening, hint: copy.tapToStop, ...STATE_COLORS.listening },
    processing: { label: copy.processing, hint: copy.understanding, ...STATE_COLORS.processing },
    responding: { label: copy.responding, hint: copy.findingRoutes, ...STATE_COLORS.responding },
    speaking: { label: copy.speaking, hint: copy.stopSpeaking, ...STATE_COLORS.speaking },
    error: { label: copy.error, hint: copy.retry, ...STATE_COLORS.error },
  } as const;
  const cfg = STATE_CONFIG[voiceState];

  useEffect(() => () => {
    if (clarificationListenTimerRef.current !== null) window.clearTimeout(clarificationListenTimerRef.current);
  }, []);

  // Start voice capture only after hydration. Unsupported browsers get text input.
  useEffect(() => {
    if (!isSupported) {
      setShowText(true);
      return;
    }

    const timer = window.setTimeout(() => startListening(), 400);
    return () => window.clearTimeout(timer);
  }, [isSupported, startListening]);

  // Process the final transcript, and recover cleanly if the user said nothing.
  useEffect(() => {
    if (voiceState !== 'processing') return;
    if (transcript.trim()) {
      processInput(transcript);
    } else {
      setMicError(copy.noSpeech);
      setVoiceState('error');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceState]);

  async function processInput(text: string) {
    const cleanText = text.trim();
    if (!cleanText) {
      setVoiceState('error');
      setMicError(copy.noSpeech);
      return;
    }
    if (processingRef.current) return;

    processingRef.current = true;
    const responseLanguage = detectResponseLanguage(cleanText, language);
    addTurn('user', cleanText);
    setVoiceState('responding');
    setMicError(null);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          conversationHistory: conversationTurns,
          currentIntent: intent,
          origin,
          originCoordinates,
          originSource,
          selectedJourneyId,
          language: responseLanguage,
        }),
      });
      if (!res.ok) throw new Error(`Chat request failed: ${res.status}`);

      const data = await res.json();
      if (!data.intent) throw new Error('The assistant returned an invalid response.');

      setIntent(data.intent);
      // Only an explicitly spoken origin becomes the active trip origin.
      // A GPS/saved default remains untouched when the user did not say 'from …'.
      if (data.intent.origin && data.intent.originMentioned) setOrigin(data.intent.origin, 'spoken');
      addTurn('assistant', data.message || 'I have updated your journey.');
      setAiMessage(data.message || 'I have updated your journey.');

      // Preserve an intentionally empty result set: never silently show routes
      // that violate the user's budget or requested comparison.
      const allJourneys = DEFAULT_JOURNEYS;
      const matchingJourneys = (Array.isArray(data.journeys)
        ? allJourneys.filter(journey => data.journeys.includes(journey.id))
        : allJourneys).map(journey => withArrivalDeadline(journey, data.intent.arrivalDeadline ?? null));
      const nextSortKey = data.sortKey ?? data.intent.priority ?? 'best_value';
      const orderedJourneys = sortJourneys(matchingJourneys, nextSortKey);
      setJourneys(matchingJourneys);
      setSortKey(nextSortKey);

      // A spoken refinement changes the user's preference. Make the top
      // recommendation the active journey as well as the first card, so the
      // Map screen doesn't keep showing a previously selected route.
      const preferenceChanged = Boolean(data.intent.followUp)
        || (data.intent.priority && data.intent.priority !== intent?.priority);
      if (orderedJourneys.length > 0 && (preferenceChanged || !matchingJourneys.some(journey => journey.id === selectedJourneyId))) {
        selectJourney(orderedJourneys[0].id);
      }

      const response = data.message || generateResponse(data.intent, matchingJourneys.length, responseLanguage);

      // Ask for missing information in the conversation instead of navigating
      // to an empty results page.
      if (data.needsClarification) {
        if (isSupported) {
          // Keep the conversation moving: speak the clarification, then listen
          // for the user's answer as the next turn in the same journey.
          speak(response, () => {
            clarificationListenTimerRef.current = window.setTimeout(() => {
              setMicError(null);
              setTranscript('');
              startListening(responseLanguage);
            }, 500);
          }, responseLanguage);
        } else {
          setShowText(true);
          setVoiceState('idle');
        }
        return;
      }

      if (data.unsupportedCorridor) {
        if (isSupported) speak(response, () => setVoiceState('idle'), responseLanguage);
        else { setShowText(true); setVoiceState('idle'); }
        return;
      }

      if (isSupported) {
        speak(response, () => setScreen('routes'), responseLanguage);
      } else {
        setVoiceState('idle');
        setScreen('routes');
      }
    } catch (error) {
      console.error('VoiceTrip request failed:', error);
      setVoiceState('error');
      setMicError(copy.requestFailed);
    } finally {
      processingRef.current = false;
    }
  }

  function handleMicBtn() {
    if (voiceState === 'listening') {
      stopListening();
    } else if (voiceState === 'speaking') {
      cancelSpeech();
    } else if (voiceState === 'idle' || voiceState === 'error') {
      setMicError(null);
      setTranscript('');
      startListening();
    }
  }

  function handleTextSubmit() {
    if (!textInput.trim()) return;
    setTranscript(textInput);
    setTextInput('');
    processInput(textInput);
  }

  return (
    <div className="flex flex-col h-full items-center">
      {/* Top bar */}
      <div className="w-full flex justify-between items-center px-6 pt-4 pb-0 flex-shrink-0">
        <button onClick={() => setScreen('home')} className="text-[14px] font-medium text-[#007AFF]">
          ‹ Home
        </button>
        <Image src="/brand/voicetrip-wordmark.png" alt="VoiceTrip" width={629} height={157} className="h-[25px] w-auto object-contain" />
        <div className="w-16"/>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center w-full px-8 pb-10 gap-0">
        {/* State label */}
        <div className={`text-[13px] font-medium tracking-[0.02em] mb-7 ${
          voiceState === 'listening' || voiceState === 'speaking' ? 'text-[#67E8F9]' :
          voiceState === 'responding' ? 'text-[#007AFF]' :
          voiceState === 'error' ? 'text-[#FF453A]' : 'text-[#8E8E93]'
        }`}>
          {cfg.label}
        </div>

        {/* Waveform */}
        <Waveform state={voiceState} />

        {/* Transcript */}
        <div className="w-full bg-[#1C1C1E] border border-[#38383A] rounded-[20px] p-4 mt-6 mb-5 min-h-[72px]">
          <div className="text-[15px] text-white leading-relaxed">
            {transcript || (voiceState === 'idle' ? (
              <span className="text-[#8E8E93]">Your speech will appear here...</span>
            ) : null)}
            {voiceState === 'listening' && <span className="inline-block w-[2px] h-[16px] bg-[#67E8F9] ml-[2px] align-middle animate-pulse"/>}
          </div>
          {aiMessage && (
            <div className="mt-3 pt-3 border-t border-[#38383A] text-[12px] text-[#8E8E93] leading-relaxed">
              {aiMessage}
            </div>
          )}
        </div>

        {/* Error message */}
        {micError && (
          <div className="w-full bg-[#FF453A]/10 border border-[#FF453A]/30 rounded-[14px] p-3 mb-4">
            <div className="text-[12px] text-[#FF453A] leading-relaxed">{micError}</div>
          </div>
        )}

        {/* Hint */}
        <div className="text-[12px] text-[#8E8E93] mb-6">{cfg.hint}</div>

        {/* Mic button */}
        <button
          onClick={handleMicBtn}
          aria-label={voiceState === 'listening' ? 'Stop listening' : voiceState === 'speaking' ? 'Stop speaking' : 'Start microphone'}
          className="w-[68px] h-[68px] rounded-full flex items-center justify-center text-[22px] transition-all active:scale-90 mb-2 font-medium"
          style={{ background: cfg.btnBg, color: cfg.btnColor }}
        >
          {voiceState === 'processing' || voiceState === 'responding' ? (
            <span aria-hidden="true" className="animate-spin text-[26px]">⟳</span>
          ) : voiceState === 'speaking' ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          ) : (
            <MicIcon size={28} strokeWidth={2} />
          )}
        </button>

        {/* Cancel */}
        <button
          onClick={() => { if (clarificationListenTimerRef.current !== null) window.clearTimeout(clarificationListenTimerRef.current); stopListening(); cancelSpeech(); setScreen('home'); }}
          className="text-[13px] text-[#8E8E93] py-2 px-4 mt-2"
        >
          {copy.cancel}
        </button>

        {/* Text fallback toggle */}
        <button
          onClick={() => setShowText(!showText)}
          className="text-[12px] text-[#007AFF] mt-2"
        >
          {showText ? copy.hideKeyboard : copy.typeInstead}
        </button>

        {showText && (
          <div className="w-full mt-3 flex gap-2">
            <input
              type="text"
              value={textInput}
              onChange={e => setTextInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleTextSubmit()}
              placeholder={copy.inputPlaceholder}
              className="flex-1 bg-[#1C1C1E] border border-[#38383A] rounded-[12px] px-4 py-3 text-[13px] text-white placeholder-[#8E8E93] outline-none"
            />
            <button
              onClick={handleTextSubmit}
              className="bg-[#007AFF] text-white rounded-[12px] px-4 py-3 text-[13px] font-semibold"
            >
              {copy.go}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
