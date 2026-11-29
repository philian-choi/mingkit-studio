'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Episode } from '@/types';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Mic,
  Square,
  Download,
  Settings2,
  Maximize2,
  Minimize2,
  X,
  Type,
  FlipHorizontal,
  Eye,
  ChevronsUp,
  ChevronsDown,
} from 'lucide-react';

interface TeleprompterModalProps {
  episode: Episode;
  onClose: () => void;
}

export function TeleprompterModal({ episode, onClose }: TeleprompterModalProps) {
  // Prompter Scroll State
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(38); // pixels per second
  const [fontSize, setFontSize] = useState(34); // px
  const [lineHeight, setLineHeight] = useState(2.0);
  const [isMirrored, setIsMirrored] = useState(false);
  const [showEyeLine, setShowEyeLine] = useState(true);
  const [removePeriods, setRemovePeriods] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [takeCount, setTakeCount] = useState(1);
  const [micVolume, setMicVolume] = useState(0);

  // Refs
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Prepare prompter text (strip markdown hashes, remove periods if enabled)
  const prompterText = React.useMemo(() => {
    let text = episode.narration || episode.markdown;
    // Remove markdown headers #, ##, etc.
    text = text.replace(/^#+\s+/gm, '');
    // Clean bullet points
    text = text.replace(/^[\*\-]\s+/gm, '');
    if (removePeriods) {
      text = text.replace(/\./g, ' ');
    }
    return text.trim();
  }, [episode, removePeriods]);

  // Keyboard shortcut listener (Space = play/pause, Esc = close, Up/Down = speed)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        setSpeed((prev) => Math.min(150, prev + 5));
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        setSpeed((prev) => Math.max(10, prev - 5));
      } else if (e.code === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Auto-scroll animation loop
  useEffect(() => {
    const scrollContainer = scrollAreaRef.current;
    if (!scrollContainer) return;

    if (isPlaying) {
      const scrollStep = (timestamp: number) => {
        if (!lastTimestampRef.current) lastTimestampRef.current = timestamp;
        const delta = (timestamp - lastTimestampRef.current) / 1000;
        lastTimestampRef.current = timestamp;

        if (scrollContainer) {
          scrollContainer.scrollTop += speed * delta;
          const maxScroll = scrollContainer.scrollHeight - scrollContainer.clientHeight;
          if (maxScroll > 0) {
            setScrollProgress(Math.min(100, (scrollContainer.scrollTop / maxScroll) * 100));
          }
        }

        animFrameIdRef.current = requestAnimationFrame(scrollStep);
      };

      lastTimestampRef.current = performance.now();
      animFrameIdRef.current = requestAnimationFrame(scrollStep);
    } else {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      lastTimestampRef.current = null;
    }

    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [isPlaying, speed]);

  // Audio Recording with MediaRecorder & VU meter
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Audio Context for visualizer
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      // VU Meter loop
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateVolume = () => {
        if (analyserRef.current) {
          analyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          setMicVolume(Math.min(100, Math.round((avg / 128) * 100)));
          if (isRecording) {
            requestAnimationFrame(updateVolume);
          }
        }
      };
      requestAnimationFrame(updateVolume);

      // MediaRecorder
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(audioUrl);
        // Stop audio tracks
        stream.getTracks().forEach((track) => track.stop());
        if (audioContextRef.current) {
          audioContextRef.current.close();
        }
      };

      mediaRecorder.start(200);
      setIsRecording(true);
      setIsRecordingPaused(false);
      setRecordingTime(0);

      // Timer
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);

      // Start scrolling together!
      setIsPlaying(true);
    } catch (err) {
      console.error('Microphone access denied:', err);
      alert('마이크 접근 권한이 필요합니다. 브라우저 설정에서 마이크를 허용해주세요.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsRecordingPaused(false);
      setIsPlaying(false);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      setMicVolume(0);
      setTakeCount((c) => c + 1);
    }
  };

  const downloadRecording = () => {
    if (!recordedAudioUrl) return;
    const a = document.createElement('a');
    a.href = recordedAudioUrl;
    a.download = `[밍킷_Ep${episode.number}_${episode.restaurant}]_Take${takeCount - 1}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handleResetScroll = () => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = 0;
      setScrollProgress(0);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-[#09090b] text-white flex flex-col select-none overflow-hidden"
    >
      {/* Top Header Bar */}
      <header className="h-14 px-3 sm:px-4 bg-[#121215] border-b border-zinc-800 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          <span className="px-2 py-0.5 rounded text-[11px] sm:text-xs font-bold bg-amber-500 text-black shrink-0">
            EP {episode.number}
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-xs sm:text-sm text-zinc-100 truncate max-w-[110px] sm:max-w-[240px] md:max-w-md">
              {episode.restaurant}
            </span>
            <span className="text-[10px] sm:text-[11px] text-zinc-400 truncate hidden xs:inline">
              낭독 {episode.narrationCharCount.toLocaleString()}자 | 약 {episode.estimatedTime}
            </span>
          </div>
        </div>

        {/* Recording & Timer Section */}
        <div className="flex items-center space-x-2 sm:space-x-4 shrink-0">
          {/* VU Meter & Record Button */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 bg-zinc-900 px-2 sm:px-3 py-1.5 rounded-md border border-zinc-800 text-xs">
            {isRecording ? (
              <>
                <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
                <span className="text-[11px] sm:text-xs font-mono font-bold text-red-400 whitespace-nowrap">
                  REC {formatTime(recordingTime)}
                </span>
                {/* Visual Mic Meter */}
                <div className="w-10 sm:w-16 h-2 bg-zinc-800 rounded overflow-hidden flex items-center shrink-0">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-75"
                    style={{ width: `${micVolume}%` }}
                  />
                </div>
                <button
                  onClick={stopRecording}
                  className="p-1 rounded bg-red-600 hover:bg-red-500 text-white cursor-pointer"
                  title="녹음 정지"
                >
                  <Square className="w-3.5 h-3.5 fill-white" />
                </button>
              </>
            ) : (
              <button
                onClick={startRecording}
                className="flex items-center space-x-1 sm:space-x-1.5 text-[11px] sm:text-xs font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Mic className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <span>녹음 (Take {takeCount})</span>
              </button>
            )}
          </div>

          {/* Download button if recording exists */}
          {recordedAudioUrl && !isRecording && (
            <button
              onClick={downloadRecording}
              className="flex items-center space-x-1 px-2 py-1.5 rounded bg-emerald-600/20 text-emerald-400 border border-emerald-500/40 text-xs font-medium hover:bg-emerald-600/30 transition-colors cursor-pointer"
              title="최근 녹음 음원 다운로드"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">다운</span>
            </button>
          )}

          {/* Fullscreen & Close */}
          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs cursor-pointer hidden sm:block"
            title="전체화면 전환"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded bg-zinc-800 hover:bg-red-600 text-zinc-300 hover:text-white text-xs cursor-pointer"
            title="프롬프터 닫기 (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="w-full h-1 bg-zinc-900">
        <div
          className="h-full bg-amber-500 transition-all duration-100"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Main Prompter Display Area */}
      <div className="relative flex-1 overflow-hidden bg-black flex justify-center">
        {/* Eye-line reading band guide */}
        {showEyeLine && (
          <div className="absolute top-1/2 left-0 right-0 -translate-y-1/2 pointer-events-none z-10 flex items-center justify-between px-6">
            <div className="w-8 h-8 flex items-center justify-center text-amber-500/80">
              ▶
            </div>
            <div className="flex-1 h-20 border-y border-amber-500/30 bg-amber-500/[0.04]" />
            <div className="w-8 h-8 flex items-center justify-center text-amber-500/80">
              ◀
            </div>
          </div>
        )}

        {/* Scrollable Script Canvas */}
        <div
          ref={scrollAreaRef}
          onClick={() => setIsPlaying((p) => !p)}
          className={`prompter-scroll w-full max-w-4xl h-full overflow-y-auto px-4 sm:px-12 md:px-16 py-[25vh] sm:py-[40vh] transition-transform cursor-pointer ${
            isMirrored ? 'teleprompter-mirrored' : ''
          }`}
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: lineHeight,
          }}
        >
          <div className="space-y-8 font-medium text-zinc-100 tracking-wide">
            {prompterText.split('\n\n').map((paragraph, idx) => (
              <p
                key={idx}
                className="hover:text-amber-300 transition-colors cursor-text"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Floating Control Console */}
      <footer className="h-16 px-4 bg-[#121215] border-t border-zinc-800 flex items-center justify-between gap-2 overflow-x-auto z-20">
        {/* Left: Playback & Speed Controls */}
        <div className="flex items-center space-x-3 shrink-0">
          <button
            onClick={() => setIsPlaying((p) => !p)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md font-bold text-xs cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              isPlaying
                ? 'bg-amber-500 text-black hover:bg-amber-400'
                : 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700 border border-zinc-700'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-black" />
                <span>일시정지 (Space)</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-zinc-100" />
                <span>스크롤 재생 (Space)</span>
              </>
            )}
          </button>

          <button
            onClick={handleResetScroll}
            className="p-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs cursor-pointer border border-zinc-700 shrink-0"
            title="처음으로 되감기"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Speed adjuster */}
          <div className="flex items-center space-x-2 bg-zinc-900 px-3 py-1.5 rounded border border-zinc-800 text-xs shrink-0 whitespace-nowrap">
            <span className="text-zinc-400 font-medium">속도:</span>
            <input
              type="range"
              min={10}
              max={120}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-20 sm:w-24 accent-amber-500 cursor-pointer"
            />
            <span className="font-mono font-bold text-amber-400 w-10 text-right">
              {speed}px
            </span>
          </div>
        </div>

        {/* Center: Font Size & Presets */}
        <div className="hidden lg:flex items-center space-x-3 shrink-0">
          <div className="flex items-center space-x-2 bg-zinc-900 px-3 py-1.5 rounded border border-zinc-800 text-xs whitespace-nowrap">
            <Type className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-zinc-400">크기:</span>
            <button
              onClick={() => setFontSize((s) => Math.max(22, s - 3))}
              className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs"
            >
              -
            </button>
            <span className="font-mono text-zinc-200">{fontSize}px</span>
            <button
              onClick={() => setFontSize((s) => Math.min(64, s + 3))}
              className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs"
            >
              +
            </button>
          </div>
        </div>

        {/* Right: Toggle Options */}
        <div className="flex items-center space-x-2 text-xs shrink-0">
          {/* Eye-line guide toggle */}
          <button
            onClick={() => setShowEyeLine((prev) => !prev)}
            className={`flex items-center space-x-1 px-2.5 py-1.5 rounded border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              showEyeLine
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/40'
                : 'bg-zinc-900 text-zinc-400 border-zinc-800'
            }`}
            title="시선 집중 가이드 라인"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">시선 가이드</span>
          </button>

          {/* Mirror toggle for teleprompter glass */}
          <button
            onClick={() => setIsMirrored((prev) => !prev)}
            className={`flex items-center space-x-1 px-2.5 py-1.5 rounded border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              isMirrored
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/40'
                : 'bg-zinc-900 text-zinc-400 border-zinc-800'
            }`}
            title="하드웨어 프롬프터 유리용 좌우 반전 모드"
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">유리 반전</span>
          </button>

          {/* Remove periods toggle */}
          <button
            onClick={() => setRemovePeriods((prev) => !prev)}
            className={`flex items-center space-x-1 px-2.5 py-1.5 rounded border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              removePeriods
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/40'
                : 'bg-zinc-900 text-zinc-400 border-zinc-800'
            }`}
            title="밍킷 AVD 규칙: 온점/마침표 100% 제거"
          >
            <span className="font-mono font-bold">. ✕</span>
            <span className="hidden sm:inline">마침표 제거</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
