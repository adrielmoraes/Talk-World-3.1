
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import type { StatusUpdate as StatusDataType, User } from '@/lib/data';
import { Progress } from './ui/progress';

interface StatusUpdate extends StatusDataType {
  timestamp: Date;
}

interface StatusGroup {
  user: User;
  updates: StatusUpdate[];
}

interface StatusViewerProps {
  statusGroups: StatusGroup[];
  initialGroupIndex: number;
  onClose: () => void;
}

function timeSince(date: Date) {
  if (!date) return '';
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) return `${Math.floor(interval)}y`;
  interval = seconds / 2592000;
  if (interval > 1) return `${Math.floor(interval)}mo`;
  interval = seconds / 86400;
  if (interval > 1) return `${Math.floor(interval)}d`;
  interval = seconds / 3600;
  if (interval > 1) return `${Math.floor(interval)}h`;
  interval = seconds / 60;
  if (interval > 1) return `${Math.floor(interval)}m`;
  return 'Just now';
}

const STATUS_DURATION = 5000; // 5 seconds per status

const StatusViewer: React.FC<StatusViewerProps> = ({
  statusGroups,
  initialGroupIndex,
  onClose,
}) => {
  const [currentGroupIndex, setCurrentGroupIndex] = useState(initialGroupIndex);
  const [currentStatusIndex, setCurrentStatusIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const progressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  const activeGroup = statusGroups[currentGroupIndex];
  const activeStatus = activeGroup?.updates[currentStatusIndex];

  const goToNextStatus = useCallback(() => {
    setCurrentStatusIndex((prevIndex) => {
      if (prevIndex < activeGroup.updates.length - 1) {
        return prevIndex + 1;
      }
      return prevIndex; // Stay on last if no next group
    });
  }, [activeGroup]);

  const goToPrevStatus = useCallback(() => {
    setCurrentStatusIndex((prevIndex) => {
      if (prevIndex > 0) {
        return prevIndex - 1;
      }
      return prevIndex;
    });
  }, []);
  
  const goToNextGroup = useCallback(() => {
    if (currentGroupIndex < statusGroups.length - 1) {
      setCurrentGroupIndex(currentGroupIndex + 1);
      setCurrentStatusIndex(0);
    } else {
      onClose(); // Close viewer if it's the last group
    }
  }, [currentGroupIndex, statusGroups, onClose]);

  const goToPrevGroup = useCallback(() => {
    if (currentGroupIndex > 0) {
      setCurrentGroupIndex(currentGroupIndex - 1);
      setCurrentStatusIndex(0);
    }
  }, [currentGroupIndex]);


  useEffect(() => {
    if (!activeGroup || isPaused) return;

    setProgress(0); // Reset progress for new status

    // Clear existing timers
    if (timerRef.current) clearTimeout(timerRef.current);
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);

    // Timer to advance to the next status/group
    timerRef.current = setTimeout(() => {
      if (currentStatusIndex < activeGroup.updates.length - 1) {
        goToNextStatus();
      } else {
        goToNextGroup();
      }
    }, STATUS_DURATION);

    // Timer for the progress bar animation
    const startTime = Date.now();
    progressTimerRef.current = setInterval(() => {
      const elapsedTime = Date.now() - startTime;
      const newProgress = (elapsedTime / STATUS_DURATION) * 100;
      if (newProgress >= 100) {
        clearInterval(progressTimerRef.current!);
      } else {
        setProgress(newProgress);
      }
    }, 50);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, [currentStatusIndex, currentGroupIndex, activeGroup, isPaused, goToNextStatus, goToNextGroup]);
  
  const handleInteraction = (action: 'next' | 'prev') => {
      if (action === 'next') {
          if (currentStatusIndex === activeGroup.updates.length - 1) {
              goToNextGroup();
          } else {
              goToNextStatus();
          }
      } else {
          if (currentStatusIndex === 0) {
              goToPrevGroup();
          } else {
              goToPrevStatus();
          }
      }
  }

  const handleMouseDown = () => setIsPaused(true);
  const handleMouseUp = () => setIsPaused(false);

  if (!activeGroup || !activeStatus) {
    return null; // Or a loading spinner
  }

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center">
      <div className="relative w-full h-full max-w-lg max-h-screen">
        {/* Click handlers for next/prev */}
        <div className="absolute left-0 top-0 h-full w-1/3 z-20" onClick={() => handleInteraction('prev')} />
        <div className="absolute right-0 top-0 h-full w-1/3 z-20" onClick={() => handleInteraction('next')} />

        {/* Header */}
        <div className="absolute top-0 left-0 right-0 p-4 z-30 bg-gradient-to-b from-black/50 to-transparent">
          <div className="flex items-center justify-between w-full mb-2 gap-2">
             {activeGroup.updates.map((_, index) => (
                <div key={index} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-white transition-all duration-[50ms] ease-linear"
                        style={{ width: `${index === currentStatusIndex ? progress : (index < currentStatusIndex ? 100 : 0)}%` }}
                    />
                </div>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarImage src={activeGroup.user.avatar} />
                <AvatarFallback>{activeGroup.user.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-bold text-white">{activeGroup.user.name}</p>
                <p className="text-xs text-gray-300">{timeSince(activeStatus.timestamp)}</p>
              </div>
            </div>
            <button onClick={onClose} className="text-white">
              <X size={28} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div 
          className="w-full h-full flex items-center justify-center"
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchEnd={handleMouseUp}
        >
          <Image
            src={activeStatus.image}
            alt={`Status from ${activeGroup.user.name}`}
            fill
            className="object-contain"
            priority
          />
          {activeStatus.caption && (
             <div className="absolute bottom-10 left-4 right-4 p-4 bg-black/50 rounded-lg text-center">
                <p className="text-white text-lg">{activeStatus.caption}</p>
             </div>
          )}
        </div>

        {/* Navigation Buttons (desktop) */}
        <button onClick={() => handleInteraction('prev')} className="absolute left-2 top-1/2 -translate-y-1/2 z-30 bg-white/20 hover:bg-white/40 text-white rounded-full p-2 hidden md:block">
            <ChevronLeft size={24} />
        </button>
         <button onClick={() => handleInteraction('next')} className="absolute right-2 top-1/2 -translate-y-1/2 z-30 bg-white/20 hover:bg-white/40 text-white rounded-full p-2 hidden md:block">
            <ChevronRight size={24} />
        </button>

      </div>
    </div>
  );
};

export default StatusViewer;
