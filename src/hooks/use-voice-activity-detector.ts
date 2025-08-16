
import { useRef, useCallback } from 'react';

interface VADOptions {
  onChunkReady: (chunk: Blob) => void;
  minChunkDuration?: number;
  maxChunkDuration?: number;
  silenceThreshold?: number; // in dB
  silenceDuration?: number; // in ms
}

export const useVoiceActivityDetector = ({
  onChunkReady,
  minChunkDuration = 3000,
  maxChunkDuration = 5000,
  silenceThreshold = -50,
  silenceDuration = 2000,
}: VADOptions) => {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const maxDurationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const isSpeakingRef = useRef(false);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const processAudioChunk = useCallback(() => {
    if (audioChunksRef.current.length > 0) {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      onChunkReady(audioBlob);
      audioChunksRef.current = [];
    }
  }, [onChunkReady]);

  const startNewRecording = useCallback((stream: MediaStream) => {
    if (mediaRecorderRef.current?.state === 'recording') return;

    audioChunksRef.current = [];
    mediaRecorderRef.current = new MediaRecorder(stream);
    
    mediaRecorderRef.current.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunksRef.current.push(event.data);
      }
    };
    
    mediaRecorderRef.current.onstop = () => {
        processAudioChunk();
    };

    mediaRecorderRef.current.start();
    
    // Safety net: stop recording after max duration
    if (maxDurationTimerRef.current) clearTimeout(maxDurationTimerRef.current);
    maxDurationTimerRef.current = setTimeout(stopRecording, maxChunkDuration);

  }, [processAudioChunk, stopRecording, maxChunkDuration]);


  const monitor = useCallback(() => {
    if (!analyserRef.current || !mediaRecorderRef.current) {
      return;
    }

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
    const volume = 20 * Math.log10(average / 255); // A simple approximation

    const speaking = volume > silenceThreshold;
    
    if (speaking && !isSpeakingRef.current) {
        // User started speaking
        isSpeakingRef.current = true;
        if(silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    } else if (!speaking && isSpeakingRef.current) {
        // User might have paused
        if (!silenceTimerRef.current) {
            silenceTimerRef.current = setTimeout(() => {
                // Silence detected for long enough, stop recording
                stopRecording();
                isSpeakingRef.current = false;
                silenceTimerRef.current = null;
            }, silenceDuration);
        }
    }

    animationFrameRef.current = requestAnimationFrame(monitor);
  }, [stopRecording, silenceThreshold, silenceDuration]);

  const start = useCallback((stream: MediaStream) => {
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    if (mediaRecorderRef.current?.state === 'recording') {
        return;
    }

    analyserRef.current = audioContextRef.current.createAnalyser();
    analyserRef.current.fftSize = 256;
    analyserRef.current.minDecibels = -90;
    analyserRef.current.maxDecibels = -10;
    analyserRef.current.smoothingTimeConstant = 0.85;

    sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
    sourceRef.current.connect(analyserRef.current);

    startNewRecording(stream); // Start recording immediately
    isSpeakingRef.current = true; // Assume speaking at start

    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = requestAnimationFrame(monitor);
  }, [monitor, startNewRecording]);

  const stop = useCallback(() => {
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (maxDurationTimerRef.current) clearTimeout(maxDurationTimerRef.current);
    if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
    }
    sourceRef.current?.disconnect();
    audioContextRef.current?.close().then(() => audioContextRef.current = null);
    
    isSpeakingRef.current = false;
    animationFrameRef.current = null;
    silenceTimerRef.current = null;
    maxDurationTimerRef.current = null;
  }, []);

  return { start, stop };
};
