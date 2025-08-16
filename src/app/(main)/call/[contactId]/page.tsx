
'use client'

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { type User } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, PhoneOff, Keypad, Volume2, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { processVoiceMessage } from '@/ai/flows/process-voice-message';
import VoiceMessagePlayer from '@/components/voice-message-player';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useVoiceActivityDetector } from '@/hooks/use-voice-activity-detector';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function CallPage() {
    const router = useRouter();
    const params = useParams();
    const { toast } = useToast();
    const { userData: currentUser } = useAuth();
    
    const contactId = params.contactId as string;
    const [contact, setContact] = useState<User | null>(null);

    const [callStatus, setCallStatus] = useState('Calling...');
    const [isMuted, setIsMuted] = useState(false);
    const [isSpeakerOn, setIsSpeakerOn] = useState(false);

    const [hasPermissions, setHasPermissions] = useState<boolean | null>(null);
    const [localTranscript, setLocalTranscript] = useState('');
    const [translatedAudioUri, setTranslatedAudioUri] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    const localStreamRef = useRef<MediaStream | null>(null);
    const [needsTranslation, setNeedsTranslation] = useState(false);

    useEffect(() => {
        const fetchContact = async () => {
            if (!contactId) return; // Guard clause
            const userDoc = await getDoc(doc(db, 'users', contactId));
            if (userDoc.exists()) {
                setContact(userDoc.data() as User);
            }
        };
        fetchContact();
    }, [contactId]);

    useEffect(() => {
        if (currentUser && contact) {
            setNeedsTranslation(currentUser.language !== contact.language);
        }
    }, [currentUser, contact]);

    const stopAllStreams = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => track.stop());
            localStreamRef.current = null;
        }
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

    const { start, stop } = useVoiceActivityDetector({
        onChunkReady: handleChunkReady,
        minChunkDuration: 3000,
        maxChunkDuration: 5000,
        silenceThreshold: -45, // dB
        silenceDuration: 1500, // ms
    });

    const setupMedia = async () => {
        stopAllStreams();
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            localStreamRef.current = stream;
            setHasPermissions(true);
            setCallStatus('Connected');

            if (needsTranslation) {
                start(stream);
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
        if (needsTranslation !== null) { // Only run when needsTranslation is determined
          setupMedia();
        }
        return () => {
            stopAllStreams();
            stop();
        };
    }, [needsTranslation]);


    const handleEndCall = () => {
        stopAllStreams();
        stop();
        router.back();
    };

    const toggleMute = () => {
        if (localStreamRef.current) {
            const isCurrentlyMuted = isMuted;
            localStreamRef.current.getAudioTracks().forEach(track => {
                track.enabled = isCurrentlyMuted;
            });
            setIsMuted(!isCurrentlyMuted);

            if (needsTranslation) {
                if (!isCurrentlyMuted) {
                    stop(); // Stop VAD when muting
                } else if (localStreamRef.current) {
                    start(localStreamRef.current); // Start VAD when unmuting
                }
            }
        }
    }

    if (!contact || !currentUser) {
        return (
            <div className="flex items-center justify-center h-screen bg-background text-foreground">
                <p>Loading contact...</p>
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
