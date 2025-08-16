
'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { users as mockUsers, type User } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, PhoneOff, Video, VideoOff, SwitchCamera } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { processVoiceMessage } from '@/ai/flows/process-voice-message';
import VoiceMessagePlayer from '@/components/voice-message-player';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useVoiceActivityDetector } from '@/hooks/use-voice-activity-detector';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function VideoCallPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { userId, userData: currentUser } = useAuth();

  const contactId = params.contactId as string;
  const [contact, setContact] = useState<User | null>(null);

  const [callStatus, setCallStatus] = useState('Connecting...');
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<'user' | 'environment'>('user');
  
  const [hasPermissions, setHasPermissions] = useState<boolean | null>(null);
  const [localTranscript, setLocalTranscript] = useState('');
  const [translatedAudioUri, setTranslatedAudioUri] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null); // For a real app, this would come from WebRTC
  const localStreamRef = useRef<MediaStream | null>(null);

  const [needsTranslation, setNeedsTranslation] = useState(false);
  
  useEffect(() => {
    const fetchContact = async () => {
        const userDoc = await getDoc(doc(db, 'users', contactId));
        if (userDoc.exists()) {
            setContact(userDoc.data() as User);
        } else {
            // Fallback to mock data if not in DB
            setContact(mockUsers.find(u => u.id === contactId) || null);
        }
    };
    if (contactId) {
        fetchContact();
    }
  }, [contactId]);

  useEffect(() => {
    if (currentUser && contact) {
        setNeedsTranslation(currentUser.language !== contact.language);
    }
  }, [currentUser, contact]);


  // Stop all media tracks
  const stopAllStreams = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
  };
  
  const handleChunkReady = async (audioBlob: Blob) => {
      if(audioBlob.size === 0 || !needsTranslation) return;

      setIsProcessing(true);
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
          const base64Audio = reader.result as string;
          try {
              if (currentUser && contact) {
                  const result = await processVoiceMessage({
                      audioDataUri: base64Audio,
                      sourceLanguage: currentUser.languageFullName,
                      targetLanguage: contact.languageFullName,
                      gender: currentUser.gender,
                  });
                  setLocalTranscript(result.transcript);
                  setTranslatedAudioUri(result.translatedAudioUri);
              }
          } catch (error) {
              console.error("AI processing failed", error);
              toast({
                  variant: 'destructive',
                  title: 'AI Error',
                  description: 'Could not process audio translation.',
              });
          } finally {
              setIsProcessing(false);
          }
      };
  };

  const { start: startVAD, stop: stopVAD } = useVoiceActivityDetector({
      onChunkReady: handleChunkReady,
      minChunkDuration: 3000,
      maxChunkDuration: 5000,
      silenceThreshold: -45,
      silenceDuration: 1500,
  });


  // Setup camera and microphone
  const setupMedia = async (facingMode: 'user' | 'environment') => {
    stopAllStreams();
    stopVAD();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: true,
      });
      localStreamRef.current = stream;
      
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setHasPermissions(true);
      setCallStatus('Connected');

      if (needsTranslation) {
        startVAD(stream);
      }

    } catch (error) {
      console.error('Error accessing media devices.', error);
      setHasPermissions(false);
      toast({
        variant: 'destructive',
        title: 'Permissions Denied',
        description: 'Camera and microphone access are required.',
      });
      setCallStatus('Permissions denied');
    }
  };
  
  useEffect(() => {
    setupMedia(cameraFacingMode);
    return () => {
      stopAllStreams();
      stopVAD();
    };
  }, [cameraFacingMode, needsTranslation]); // Re-run if needsTranslation changes

  const handleEndCall = () => {
    stopAllStreams();
    stopVAD();
    router.back();
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
        const isCurrentlyMuted = isMuted;
        localStreamRef.current.getAudioTracks().forEach(track => {
            track.enabled = isCurrentlyMuted; // Enable if it was muted, disable if not
        });
        setIsMuted(!isCurrentlyMuted);

        if (needsTranslation) {
          if (!isCurrentlyMuted) {
            stopVAD();
          } else {
            startVAD(localStreamRef.current);
          }
        }
    }
  }

  const toggleCamera = () => {
     if (localStreamRef.current) {
        const isCurrentlyOff = isCameraOff;
        localStreamRef.current.getVideoTracks().forEach(track => {
            track.enabled = isCurrentlyOff;
        });
        setIsCameraOff(!isCurrentlyOff);
    }
  }
  
  const handleSwitchCamera = () => {
    setCameraFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  }

  if (!contact || !currentUser) {
    return <div className="flex h-screen items-center justify-center">Loading contact...</div>;
  }

  return (
    <div className="fixed inset-0 flex flex-col bg-gray-900 text-white">
      {/* Remote Video */}
      <div className="relative flex-1 flex items-center justify-center bg-black">
        {/* In a real WebRTC app, this video tag would be connected to the remote peer's stream */}
        <video ref={remoteVideoRef} className="h-full w-full object-cover" playsInline autoPlay />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
            <Avatar className="h-40 w-40 border-4 border-gray-700">
                <AvatarImage src={contact.avatar} />
                <AvatarFallback>{contact.name.substring(0,2)}</AvatarFallback>
            </Avatar>
            <h1 className="text-4xl font-bold">{contact.name}</h1>
            <p className="text-lg text-gray-400">{callStatus}</p>
        </div>
        {/* Local Subtitles for the speaking user */}
         {needsTranslation && localTranscript && (
             <div className="absolute bottom-28 left-4 right-4 text-center">
                <span className="bg-black/50 px-3 py-1.5 rounded-lg text-lg">
                    {isProcessing ? '...' : localTranscript}
                </span>
             </div>
         )}
         {/* Translated Audio Player (Simulation of receiving translated audio) */}
         {needsTranslation && translatedAudioUri && (
            <div className="absolute bottom-40 right-4">
                <VoiceMessagePlayer audioUrl={translatedAudioUri} autoPlay={true} />
            </div>
         )}
      </div>

      {/* Local Video Preview */}
      <video
        ref={localVideoRef}
        className={cn(
            "absolute right-4 top-4 h-48 w-36 rounded-lg object-cover border-2 border-gray-600 shadow-lg transition-opacity",
            isCameraOff && 'opacity-0'
        )}
        autoPlay
        playsInline
        muted
      />
      {hasPermissions === false && (
         <div className="absolute inset-0 flex items-center justify-center p-4 bg-black/80">
            <Alert variant="destructive">
                <AlertTitle>Media Permissions Error</AlertTitle>
                <AlertDescription>
                    Could not access the camera and microphone. Please check your browser settings and refresh the page.
                </AlertDescription>
            </Alert>
         </div>
      )}


      {/* Controls */}
      <div className="flex items-center justify-center gap-4 bg-gray-900/80 p-4">
        <Button
          variant="secondary"
          size="icon"
          className={cn("h-14 w-14 rounded-full bg-white/10 hover:bg-white/20", isMuted && "bg-primary")}
          onClick={toggleMute}
        >
          {isMuted ? <MicOff /> : <Mic />}
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className={cn("h-14 w-14 rounded-full bg-white/10 hover:bg-white/20", isCameraOff && "bg-primary")}
          onClick={toggleCamera}
        >
          {isCameraOff ? <VideoOff /> : <Video />}
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-14 w-14 rounded-full bg-white/10 hover:bg-white/20"
          onClick={handleSwitchCamera}
          disabled={isCameraOff}
        >
          <SwitchCamera />
        </Button>
        <Button
          variant="destructive"
          size="icon"
          className="h-16 w-16 rounded-full"
          onClick={handleEndCall}
        >
          <PhoneOff size={28} />
        </Button>
      </div>
    </div>
  );
}
