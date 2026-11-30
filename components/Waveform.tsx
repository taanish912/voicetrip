'use client';
import { VoiceState } from '@/store/tripStore';

interface Props { state: VoiceState; }

const BAR_COUNT = 14;

export default function Waveform({ state }: Props) {
  const isLive = state === 'listening' || state === 'speaking';
  const isProcessing = state === 'processing' || state === 'responding';

  return (
    <div className="flex items-center gap-[3px] h-12">
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <span
          key={i}
          className="rounded-full transition-all duration-300"
          style={{
            width: 3,
            backgroundColor: isLive ? '#67E8F9' : isProcessing ? '#8E8E93' : '#38383A',
            animationName: isLive ? 'waveListen' : isProcessing ? 'waveProcess' : 'waveIdle',
            animationDuration: isLive ? '0.7s' : isProcessing ? '1.2s' : '2.5s',
            animationTimingFunction: 'ease-in-out',
            animationIterationCount: 'infinite',
            animationDelay: `${(i * 0.055).toFixed(3)}s`,
            height: 6,
          }}
        />
      ))}
      <style>{`
        @keyframes waveListen {
          0%,100% { height: 5px; }
          50% { height: 36px; }
        }
        @keyframes waveProcess {
          0%,100% { height: 4px; opacity: .3; }
          50% { height: 18px; opacity: .8; }
        }
        @keyframes waveIdle {
          0%,100% { height: 5px; opacity: .2; }
          50% { height: 9px; opacity: .4; }
        }
      `}</style>
    </div>
  );
}
