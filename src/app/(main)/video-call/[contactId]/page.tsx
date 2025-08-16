
'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { users } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, PhoneOff, Video, VideoOff, SwitchCamera } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { processVoiceMessage } from '@/ai/flows/process-voice-message';
import VoiceMessagePlayer from '@/components/voice-message-player';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const RECORDING_INTERVAL = 5000; // Process audio every 5 seconds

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
  const remoteVideoRef = useRef<HTMLVideoElement>(null); // For a real app, this would come from WebRTC
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const needsTranslation = currentUser?.language !== contact?.language;

  // Stop all media tracks
  const stopAllStreams = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
  };
  
  // Setup camera and microphone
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

      // If translation is needed, set up the MediaRecorder
      if (needsTranslation) {
        mediaRecorderRef.current = new MediaRecorder(stream);
        mediaRecorderRef.current.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };
        mediaRecorderRef.current.onstop = handleRecordingStop;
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
  
  // Effect to set up media on initial render and when camera facing mode changes
  useEffect(() => {
    setupMedia(cameraFacingMode);
    return () => stopAllStreams();
  }, [cameraFacingMode]);


  // Starts the recording interval if translation is needed and the call is not muted
  const startRecordingInterval = () => {
    if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
    recordingIntervalRef.current = setInterval(() => {
      // Start a new recording chunk if the recorder is inactive
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'inactive' && !isMuted) {
        audioChunksRef.current = [];
        mediaRecorderRef.current.start();
        
        // Stop the recording after the interval to process the chunk
        setTimeout(() => {
          if(mediaRecorderRef.current?.state === 'recording'){
            mediaRecorderRef.current.stop();
          }
        }, RECORDING_INTERVAL);
      }
    }, RECORDING_INTERVAL);
  };
  
  // Effect to manage the recording interval based on permissions and mute state
  useEffect(() => {
    if(hasPermissions && !isMuted && needsTranslation) {
        startRecordingInterval();
    } else {
        if(recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
    }
  }, [hasPermissions, isMuted, needsTranslation]);

  // Processes the recorded audio chunk when recording stops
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
          // For this simulation, we'll "receive" it and play it to demonstrate the TTS part.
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

  if (!contact || !currentUser) {
    return <div className="flex h-screen items-center justify-center">Contact not found</div>;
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
