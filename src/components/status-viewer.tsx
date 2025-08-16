
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight, Play, Pause, Volume2, VolumeX, Send, Heart, Share2, MessageSquare, Repeat } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import type { StatusUpdate as StatusDataType, User } from '@/lib/data';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { Separator } from './ui/separator';


interface StatusUpdate extends Omit<StatusDataType, 'timestamp'> {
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

const PHOTO_STATUS_DURATION = 5000; // 5 seconds per photo status

const StatusViewer: React.FC<StatusViewerProps> = ({
  statusGroups,
  initialGroupIndex,
  onClose,
}) => {
  const [currentGroupIndex, setCurrentGroupIndex] = useState(initialGroupIndex);
  const [currentStatusIndex, setCurrentStatusIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isLiked, setIsLiked] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const photoTimerRef = useRef<NodeJS.Timeout | null>(null);
  const progressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const activeGroup = statusGroups[currentGroupIndex];
  const activeStatus = activeGroup?.updates[currentStatusIndex];

  const goToNextGroup = useCallback(() => {
    if (currentGroupIndex < statusGroups.length - 1) {
      setCurrentGroupIndex(currentGroupIndex + 1);
      setCurrentStatusIndex(0);
    } else {
      onClose(); // Close viewer if it's the last group
    }
  }, [currentGroupIndex, statusGroups.length, onClose]);

  const goToNextStatus = useCallback(() => {
    if (activeGroup.updates.length > 1 && currentStatusIndex < activeGroup.updates.length - 1) {
        setCurrentStatusIndex(prev => prev + 1);
    } else {
      goToNextGroup();
    }
  }, [activeGroup, currentStatusIndex, goToNextGroup]);


  const goToPrevGroup = useCallback(() => {
    if (currentGroupIndex > 0) {
      setCurrentGroupIndex(currentGroupIndex - 1);
      const prevGroup = statusGroups[currentGroupIndex - 1];
      setCurrentStatusIndex(prevGroup.updates.length - 1);
    }
  }, [currentGroupIndex, statusGroups]);
  
  const goToPrevStatus = useCallback(() => {
    if (currentStatusIndex > 0) {
        setCurrentStatusIndex(prev => prev + 1);
    } else {
        goToPrevGroup();
    }
  }, [currentStatusIndex, goToPrevGroup]);


  const startProgressTimer = (duration: number) => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    const startTime = Date.now();
    progressTimerRef.current = setInterval(() => {
      const elapsedTime = Date.now() - startTime;
      if (isPaused) {
        clearInterval(progressTimerRef.current!);
        return;
      }
      const newProgress = (elapsedTime / duration) * 100;
      if (newProgress >= 100) {
        setProgress(100);
        clearInterval(progressTimerRef.current!);
      } else {
        setProgress(newProgress);
      }
    }, 50);
  };
  
  useEffect(() => {
    if (!activeStatus || isPaused) return;

    setProgress(0);
    setIsLiked(false);
    if (photoTimerRef.current) clearTimeout(photoTimerRef.current);
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    if (videoRef.current) {
        videoRef.current.currentTime = 0;
    }

    if (activeStatus.type === 'video' && videoRef.current) {
      videoRef.current.play().catch(console.error);
    } else {
      photoTimerRef.current = setTimeout(goToNextStatus, PHOTO_STATUS_DURATION);
      startProgressTimer(PHOTO_STATUS_DURATION);
    }

    return () => {
      if (photoTimerRef.current) clearTimeout(photoTimerRef.current);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, [currentStatusIndex, currentGroupIndex, activeStatus, isPaused, goToNextStatus]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    
    const handleTimeUpdate = () => {
      if (video.duration && !isPaused) {
        setProgress((video.currentTime / video.duration) * 100);
      }
    };
    const handleVideoEnd = () => goToNextStatus();

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleVideoEnd);
    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleVideoEnd);
    };
  }, [goToNextStatus, isPaused]);
  

  const pausePlayback = () => {
    setIsPaused(true);
    if(activeStatus?.type === 'video' && videoRef.current) videoRef.current.pause();
  };
  
  const resumePlayback = () => {
    setIsPaused(false);
    if(activeStatus?.type === 'video' && videoRef.current) videoRef.current.play();
  };
  
  const handleSendReply = () => {
    if (!replyText.trim()) return;
    // In a real app, this would send a message to the user's chat
    toast({
        title: 'Comment Sent!',
        description: `Your comment to ${activeGroup.user.name} has been sent.`,
    });
    setReplyText('');
  }

  const handleLike = () => {
    setIsLiked(!isLiked);
    if (!isLiked) {
      toast({
        title: 'Liked!',
        description: `You liked ${activeGroup.user.name}'s status.`,
      });
    }
  }
  
  const handleShareToChat = () => {
    // In a real app, this would open a contact picker
    toast({
        title: "Shared to Chat!",
        description: `Status shared successfully (simulation).`
    });
  };

  const handleRepost = () => {
    // In a real app, this would navigate to the status creation page with the media pre-filled
    toast({
        title: "Reposted!",
        description: `You've reposted ${activeGroup.user.name}'s status (simulation).`
    });
  };


  if (!activeGroup || !activeStatus) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex flex-col items-center justify-center" onMouseDown={pausePlayback} onMouseUp={resumePlayback} onTouchStart={pausePlayback} onTouchEnd={resumePlayback}>
      <div className="relative w-full h-full max-w-lg max-h-screen flex flex-col">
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
            <div className="flex items-center gap-4">
                 <button onClick={(e) => { e.stopPropagation(); setIsPaused(!isPaused); }} className="text-white">
                    {isPaused ? <Play size={24} /> : <Pause size={24} />}
                </button>
                 <button onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }} className="text-white">
                    {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
                </button>
                <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="text-white">
                  <X size={28} />
                </button>
            </div>
          </div>
        </div>

        {/* Click handlers for next/prev */}
        <div className="absolute left-0 top-0 h-full w-1/3 z-20" onClick={(e) => { e.stopPropagation(); goToPrevStatus(); }} />
        <div className="absolute right-0 top-0 h-full w-1/3 z-20" onClick={(e) => { e.stopPropagation(); goToNextStatus(); }} />


        {/* Content */}
        <div 
          className="flex-1 w-full h-full flex items-center justify-center overflow-hidden"
        >
          {activeStatus.type === 'video' ? (
              <video 
                ref={videoRef}
                key={activeStatus.mediaUrl}
                src={activeStatus.mediaUrl}
                className="object-contain w-full h-auto max-h-full"
                playsInline
                autoPlay
                muted={isMuted}
                onPlay={() => setIsPaused(false)}
                onPause={() => setIsPaused(true)}
              />
          ) : (
            <Image
              src={activeStatus.mediaUrl}
              alt={`Status from ${activeGroup.user.name}`}
              fill
              className="object-contain"
              priority
            />
          )}

          {activeStatus.caption && !replyText && (
             <div className="absolute bottom-24 left-4 right-4 p-2 bg-black/50 rounded-lg text-center pointer-events-none">
                <p className="text-white text-base">{activeStatus.caption}</p>
             </div>
          )}
        </div>

        {/* Reply Bar & Actions */}
        <div className="px-4 pb-4 z-30" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2">
                <Input 
                    type="text"
                    placeholder={`Comment on ${activeGroup.user.name}'s status...`}
                    className="bg-black/30 text-white placeholder:text-gray-300 border-white/50 rounded-full focus-visible:ring-white"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSendReply();
                    }}
                />
                 <Button 
                    variant="ghost"
                    size="icon"
                    className="rounded-full text-white hover:bg-white/20 hover:text-white"
                    onClick={handleLike}
                >
                    <Heart className={cn("w-6 h-6", isLiked && "fill-red-500 text-red-500")} />
                </Button>
                
                <Dialog>
                    <DialogTrigger asChild>
                        <Button 
                            variant="ghost"
                            size="icon"
                            className="rounded-full text-white hover:bg-white/20 hover:text-white"
                        >
                            <Share2 className="w-6 h-6"/>
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px] bg-background text-foreground" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                         <DialogHeader>
                            <DialogTitle>Share Status</DialogTitle>
                            <DialogDescription>
                                Share this status with your contacts or post it to your own status.
                            </DialogDescription>
                         </DialogHeader>
                         <div className="flex flex-col gap-2 py-4">
                            <DialogClose asChild>
                                <Button variant="outline" className="justify-start gap-3 p-6" onClick={handleShareToChat}>
                                    <MessageSquare />
                                    <div className="text-left">
                                        <p className="font-semibold">Share to Chat</p>
                                        <p className="text-xs text-muted-foreground">Send to one of your contacts.</p>
                                    </div>
                                </Button>
                            </DialogClose>
                            <DialogClose asChild>
                                <Button variant="outline" className="justify-start gap-3 p-6" onClick={handleRepost}>
                                    <Repeat />
                                     <div className="text-left">
                                        <p className="font-semibold">Share to my Status</p>
                                        <p className="text-xs text-muted-foreground">Post this on your own status.</p>
                                    </div>
                                </Button>
                            </DialogClose>
                         </div>
                    </DialogContent>
                </Dialog>

                <Button 
                    variant="default"
                    size="icon"
                    className="rounded-full bg-primary flex-shrink-0"
                    onClick={handleSendReply}
                    disabled={!replyText.trim()}
                >
                    <Send className="w-5 h-5"/>
                </Button>
            </div>
        </div>

        {/* Navigation Buttons (desktop) */}
        <button onClick={(e) => { e.stopPropagation(); goToPrevStatus(); }} className="absolute left-2 top-1/2 -translate-y-1/2 z-30 bg-white/20 hover:bg-white/40 text-white rounded-full p-2 hidden md:block">
            <ChevronLeft size={24} />
        </button>
         <button onClick={(e) => { e.stopPropagation(); goToNextStatus(); }} className="absolute right-2 top-1/2 -translate-y-1/2 z-30 bg-white/20 hover:bg-white/40 text-white rounded-full p-2 hidden md:block">
            <ChevronRight size={24} />
        </button>

      </div>
    </div>
  );
};

export default StatusViewer;
