
'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { users } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, PhoneOff, SwitchCamera, VideoOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { processVoiceMessage } from '@/ai/flows/process-voice-message';
import VoiceMessagePlayer from '@/components/voice-message-player';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const RECORDING_INTERVAL = 5000; // 5 seconds

export default function VideoCallPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { userId } = useAuth();

  const contactId = params.contactId as string;
  const contact = users.find((u) => u.id === contactId);
  const currentUser = users.find((u) => u.id === userId);

  const [callStatus, setCallStatus] = useState('Connecting...');
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<'user' | 'environment'>('user');
  
  const [hasPermissions, setHasPermissions] = useState<boolean | null>(null);
  const [localTranscript, setLocalTranscript] = useState('');
  const [translatedAudioUri, setTranslatedAudioUri] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const stopAllStreams = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
  };
  
  const setupMedia = async (facingMode: 'user' | 'environment') => {
    stopAllStreams();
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

      // Setup MediaRecorder
      mediaRecorderRef.current = new MediaRecorder(stream);
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      mediaRecorderRef.current.onstop = handleRecordingStop;
      
    } catch (error) {
      console.error('Error accessing media devices.', error);
      setHasPermissions(false);
      toast({
        variant: 'destructive',
        title: 'Permissions Denied',
        description: 'Camera and microphone access are required for video calls.',
      });
      setCallStatus('Permissions denied');
    }
  };
  
  useEffect(() => {
    setupMedia(cameraFacingMode);
    return () => {
      stopAllStreams();
      if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
    };
  }, [cameraFacingMode]);


  const startRecordingInterval = () => {
    if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
    recordingIntervalRef.current = setInterval(() => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'inactive' && !isMuted) {
        audioChunksRef.current = [];
        mediaRecorderRef.current.start(1000); // collect data in 1s chunks
        setTimeout(() => {
          if(mediaRecorderRef.current?.state === 'recording'){
            mediaRecorderRef.current.stop();
          }
        }, RECORDING_INTERVAL);
      }
    }, RECORDING_INTERVAL);
  };
  
  useEffect(() => {
    if(hasPermissions && !isMuted) {
        startRecordingInterval();
    } else {
        if(recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
    }
  }, [hasPermissions, isMuted]);


  const handleRecordingStop = async () => {
    const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
    if(audioBlob.size === 0) return;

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
          });
          setLocalTranscript(result.transcript);
          // In a real app, this URI would be sent to the other peer via a signaling server.
          // For this simulation, we'll "receive" it ourselves to demonstrate the TTS part.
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

  const handleEndCall = () => {
    stopAllStreams();
    router.back();
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach(track => {
            track.enabled = !track.enabled;
        });
        setIsMuted(prev => !prev);
    }
  }

  const toggleCamera = () => {
     if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach(track => {
            track.enabled = !track.enabled;
        });
        setIsCameraOff(prev => !prev);
    }
  }
  
  const handleSwitchCamera = () => {
    setCameraFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  }

  if (!contact) {
    return <div className="flex h-screen items-center justify-center">Contact not found</div>;
  }

  return (
    <div className="fixed inset-0 flex flex-col bg-gray-900 text-white">
      {/* Remote Video */}
      <div className="relative flex-1 flex items-center justify-center bg-black">
        <video ref={remoteVideoRef} className="h-full w-full object-cover" playsInline autoPlay />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
            <Avatar className="h-40 w-40 border-4 border-gray-700">
                <AvatarImage src={contact.avatar} />
                <AvatarFallback>{contact.name.substring(0,2)}</AvatarFallback>
            </Avatar>
            <h1 className="text-4xl font-bold">{contact.name}</h1>
            <p className="text-lg text-gray-400">{callStatus}</p>
        </div>
        {/* Local Subtitles */}
         {localTranscript && (
             <div className="absolute bottom-28 left-4 right-4 text-center">
                <span className="bg-black/50 px-3 py-1.5 rounded-lg text-lg">
                    {localTranscript}
                </span>
             </div>
         )}
         {/* Translated Audio Player (Simulation) */}
         {translatedAudioUri && (
            <div className="absolute bottom-40 right-4">
                <VoiceMessagePlayer audioUrl={translatedAudioUri} />
            </div>
         )}
      </div>

      {/* Local Video */}
      <video
        ref={localVideoRef}
        className={cn(
            "absolute right-4 top-4 h-48 w-36 rounded-lg object-cover border-2 border-gray-600 shadow-lg",
            isCameraOff && 'hidden'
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
          className="h-14 w-14 rounded-full bg-white/10 hover:bg-white/20"
          onClick={toggleMute}
        >
          {isMuted ? <MicOff /> : <Mic />}
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-14 w-14 rounded-full bg-white/10 hover:bg-white/20"
          onClick={toggleCamera}
        >
          {isCameraOff ? <VideoOff /> : <SwitchCamera />}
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
