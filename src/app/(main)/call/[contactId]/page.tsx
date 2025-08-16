
'use client'

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { users } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, PhoneOff, Keypad, Volume2, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { processVoiceMessage } from '@/ai/flows/process-voice-message';
import VoiceMessagePlayer from '@/components/voice-message-player';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const RECORDING_INTERVAL = 5000; // Process audio every 5 seconds

export default function CallPage() {
    const router = useRouter();
    const params = useParams();
    const { toast } = useToast();
    const { userId } = useAuth();
    
    const contactId = params.contactId as string;
    const contact = users.find(u => u.id === contactId);
    const currentUser = users.find((u) => u.id === userId);

    const [callStatus, setCallStatus] = useState('Calling...');
    const [isMuted, setIsMuted] = useState(false);
    const [isSpeakerOn, setIsSpeakerOn] = useState(false);

    const [hasPermissions, setHasPermissions] = useState<boolean | null>(null);
    const [localTranscript, setLocalTranscript] = useState('');
    const [translatedAudioUri, setTranslatedAudioUri] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);

    const needsTranslation = currentUser?.language !== contact?.language;

    const stopAllStreams = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => track.stop());
            localStreamRef.current = null;
        }
        if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
    };

    const setupMedia = async () => {
        stopAllStreams();
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            localStreamRef.current = stream;
            setHasPermissions(true);
            setCallStatus('Connected');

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
                description: 'Microphone access is required for calls.',
            });
            setCallStatus('Permissions denied');
        }
    };
    
    useEffect(() => {
        setupMedia();
        return () => stopAllStreams();
    }, []);

    const startRecordingInterval = () => {
        if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = setInterval(() => {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'inactive' && !isMuted) {
                audioChunksRef.current = [];
                mediaRecorderRef.current.start();
                setTimeout(() => {
                    if (mediaRecorderRef.current?.state === 'recording') {
                        mediaRecorderRef.current.stop();
                    }
                }, RECORDING_INTERVAL);
            }
        }, RECORDING_INTERVAL);
    };

    useEffect(() => {
        if (hasPermissions && !isMuted && needsTranslation) {
            startRecordingInterval();
        } else {
            if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
        }
    }, [hasPermissions, isMuted, needsTranslation]);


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

    if (!contact || !currentUser) {
        return (
            <div className="flex items-center justify-center h-screen bg-background text-foreground">
                <p>Contact not found.</p>
                <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-background text-foreground flex flex-col items-center justify-between p-8">
            <div className="flex flex-col items-center pt-24 text-center">
                <Avatar className="h-32 w-32 border-4 border-white shadow-lg">
                    <AvatarImage src={contact.avatar} alt={contact.name} />
                    <AvatarFallback>{contact.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <h1 className="text-4xl font-bold mt-6">{contact.name}</h1>
                <p className="text-lg text-muted-foreground mt-2">{callStatus}</p>

                {hasPermissions === false && (
                    <div className="mt-4">
                        <Alert variant="destructive">
                            <AlertTitle>Microphone Access Required</AlertTitle>
                            <AlertDescription>
                                Please allow microphone access to use this feature.
                            </AlertDescription>
                        </Alert>
                    </div>
                 )}

                {needsTranslation && localTranscript && (
                    <div className="absolute bottom-1/2 translate-y-10 left-4 right-4 text-center">
                        <span className="bg-black/50 px-3 py-1.5 rounded-lg text-lg text-white">
                            {isProcessing ? '...' : localTranscript}
                        </span>
                    </div>
                )}
                 {needsTranslation && translatedAudioUri && (
                    <div className="absolute bottom-1/2 right-4">
                        <VoiceMessagePlayer audioUrl={translatedAudioUri} autoPlay={true} />
                    </div>
                 )}
            </div>
            
            <div className="flex flex-col items-center gap-8 w-full">
                <div className="grid grid-cols-2 gap-x-12 gap-y-8 w-full max-w-sm">
                    <div className="flex flex-col items-center gap-2">
                        <Button 
                            variant="outline" 
                            size="icon" 
                            className={cn("h-16 w-16 rounded-full", isMuted && "bg-primary text-primary-foreground")}
                            onClick={toggleMute}
                        >
                            {isMuted ? <MicOff className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
                        </Button>
                        <span className="text-sm">Mute</span>
                    </div>
                     <div className="flex flex-col items-center gap-2">
                        <Button variant="outline" size="icon" className="h-16 w-16 rounded-full">
                            <Keypad className="h-7 w-7" />
                        </Button>
                         <span className="text-sm">Keypad</span>
                    </div>
                     <div className="flex flex-col items-center gap-2">
                         <Button 
                            variant="outline" 
                            size="icon" 
                            className={cn("h-16 w-16 rounded-full", isSpeakerOn && "bg-primary text-primary-foreground")}
                            onClick={() => setIsSpeakerOn(!isSpeakerOn)}
                        >
                            <Volume2 className="h-7 w-7" />
                        </Button>
                         <span className="text-sm">Speaker</span>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                         <Button variant="outline" size="icon" className="h-16 w-16 rounded-full">
                            <UserPlus className="h-7 w-7" />
                        </Button>
                         <span className="text-sm">Add participant</span>
                    </div>
                </div>
                <Button 
                    size="lg"
                    className="h-16 w-16 rounded-full bg-destructive hover:bg-destructive/90"
                    onClick={handleEndCall}
                >
                    <PhoneOff className="h-8 w-8" />
                </Button>
            </div>
        </div>
    );
}


    