
'use client'

import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Mic } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { useAudioPlayer } from '@/hooks/use-audio-player';

interface VoiceMessagePlayerProps {
  audioUrl: string;
  userAvatar?: string;
  autoPlay?: boolean;
}

const VoiceMessagePlayer: React.FC<VoiceMessagePlayerProps> = ({ audioUrl, userAvatar, autoPlay = false }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const {
    isPlaying,
    duration,
    currentTime,
    togglePlayPause,
    handleTimeUpdate,
    handleLoadedData,
    handleSeek,
  } = useAudioPlayer(audioRef);

  useEffect(() => {
    if (autoPlay && audioRef.current) {
        // Adding a small delay can help with autoplay issues
        setTimeout(() => {
            audioRef.current?.play().catch(e => console.log("Autoplay was prevented.", e));
        }, 100);
    }
  }, [audioUrl, autoPlay]);


  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (progressBarRef.current) {
      const rect = progressBarRef.current.getBoundingClientRect();
      const clickPosition = e.clientX - rect.left;
      const progressBarWidth = rect.width;
      const seekTime = (clickPosition / progressBarWidth) * duration;
      handleSeek(seekTime);
    }
  };

  return (
    <div className="flex items-center gap-2 w-64">
      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onLoadedData={handleLoadedData}
        onEnded={() => {if(audioRef.current) audioRef.current.currentTime = 0;}}
        preload="metadata"
      />
      <button
        onClick={togglePlayPause}
        className="flex-shrink-0 w-10 h-10 flex items-center justify-center bg-primary text-primary-foreground rounded-full"
      >
        {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
      </button>
      <div className="flex-1 flex items-center gap-2">
         <div className="w-full">
            <div
              ref={progressBarRef}
              className="w-full h-1 bg-gray-300 rounded-full cursor-pointer"
              onClick={handleProgressBarClick}
            >
              <div
                className="h-full bg-primary rounded-full relative"
                style={{ width: `${progress}%` }}
              >
                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3 h-3 bg-primary rounded-full shadow" />
              </div>
            </div>
            <div className="text-xs text-muted-foreground self-start mt-1 flex justify-between">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
        </div>
         <Avatar className="h-10 w-10">
            <AvatarImage src={userAvatar} />
            <AvatarFallback>
                <Mic className="w-4 h-4"/>
            </AvatarFallback>
        </Avatar>
      </div>
    </div>
  );
};

export default VoiceMessagePlayer;
