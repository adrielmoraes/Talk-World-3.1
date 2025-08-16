
'use client'

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { users } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MicOff, PhoneOff, Keypad, Volume2, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function CallPage() {
    const router = useRouter();
    const params = useParams();
    const contactId = params.contactId as string;
    
    const [callStatus, setCallStatus] = useState('Calling...');
    const [callDuration, setCallDuration] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [isSpeakerOn, setIsSpeakerOn] = useState(false);

    const contact = users.find(u => u.id === contactId);

    useEffect(() => {
        // Simulate call connection
        const connectTimer = setTimeout(() => {
            setCallStatus('00:00');
        }, 2000);

        return () => clearTimeout(connectTimer);
    }, []);

    useEffect(() => {
        if (callStatus !== 'Calling...') {
            const durationInterval = setInterval(() => {
                setCallDuration(prev => prev + 1);
            }, 1000);
            return () => clearInterval(durationInterval);
        }
    }, [callStatus]);

    useEffect(() => {
        if (callStatus !== 'Calling...') {
            const minutes = Math.floor(callDuration / 60).toString().padStart(2, '0');
            const seconds = (callDuration % 60).toString().padStart(2, '0');
            setCallStatus(`${minutes}:${seconds}`);
        }
    }, [callDuration, callStatus]);

    if (!contact) {
        return (
            <div className="flex items-center justify-center h-screen bg-background text-foreground">
                <p>Contact not found.</p>
                <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
            </div>
        );
    }
    
    const handleEndCall = () => {
        // In a real app, you'd handle call disconnection logic here
        router.back();
    };

    return (
        <div className="fixed inset-0 bg-background text-foreground flex flex-col items-center justify-between p-8">
            <div className="flex flex-col items-center pt-24 text-center">
                <Avatar className="h-32 w-32 border-4 border-white shadow-lg">
                    <AvatarImage src={contact.avatar} alt={contact.name} />
                    <AvatarFallback>{contact.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <h1 className="text-4xl font-bold mt-6">{contact.name}</h1>
                <p className="text-lg text-muted-foreground mt-2">{callStatus}</p>
            </div>
            
            <div className="flex flex-col items-center gap-8 w-full">
                <div className="grid grid-cols-2 gap-x-12 gap-y-8 w-full max-w-sm">
                    <div className="flex flex-col items-center gap-2">
                        <Button 
                            variant="outline" 
                            size="icon" 
                            className={cn("h-16 w-16 rounded-full", isMuted && "bg-primary text-primary-foreground")}
                            onClick={() => setIsMuted(!isMuted)}
                        >
                            <MicOff className="h-7 w-7" />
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

