
'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import type { Chat, Message, User } from '@/lib/data'
import { users as mockUsers } from '@/lib/data'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import { Button } from './ui/button'
import { Textarea } from './ui/textarea'
import { Paperclip, Send, Languages, Sparkles, Loader2, Info, MoreHorizontal, Copy, Trash2, CornerUpRight, ArrowRight, X, RefreshCw, Mic, Square, Trash, Camera, Check, CheckCheck } from 'lucide-react'
import { suggestTranslation } from '@/ai/flows/real-time-translation-suggestions'
import { processVoiceMessage } from '@/ai/flows/process-voice-message'
import { useToast } from '@/hooks/use-toast'
import { ScrollArea } from './ui/scroll-area'
import { Separator } from './ui/separator'
import { db } from '@/lib/firebase'
import { collection, addDoc, query, orderBy, onSnapshot, Timestamp, doc, deleteDoc, serverTimestamp, updateDoc, where, getDocs, writeBatch, setDoc, getDoc } from 'firebase/firestore'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu'
import { useAuth } from '@/hooks/use-auth'
import VoiceMessagePlayer from './voice-message-player'


interface ChatPanelProps {
  chat: Chat
}

type TypingStatus = 'typing' | 'recording' | 'idle';

function formatDate(date: Date) {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return 'Today';
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }
  return date.toLocaleDateString();
}

function MessageStatus({ status }: { status: Message['status'] }) {
  if (status === 'sent') {
    return <Check className="w-4 h-4 text-muted-foreground" />;
  }
  if (status === 'delivered') {
    return <CheckCheck className="w-4 h-4 text-muted-foreground" />;
  }
  if (status === 'read') {
    return <CheckCheck className="w-4 h-4 text-blue-500" />;
  }
  return null;
}

export default function ChatPanel({ chat }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [showOriginal, setShowOriginal] = useState<Record<string, boolean>>({});
  const { toast } = useToast()
  const [isMounted, setIsMounted] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const { userId, userData: currentUser } = useAuth();
  const [otherUser, setOtherUser] = useState<User | null>(null);
  const [otherUserStatus, setOtherUserStatus] = useState<string>('Online');
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const currentUserId = userId;

  useEffect(() => {
    const fetchOtherUser = async () => {
        const otherUserId = chat.users.find(id => id !== currentUserId);
        if (otherUserId) {
            const userDoc = await getDoc(doc(db, 'users', otherUserId));
            if (userDoc.exists()) {
                setOtherUser(userDoc.data() as User);
            }
        }
    };
    fetchOtherUser();
  }, [chat.users, currentUserId]);

  useEffect(() => {
    setIsMounted(true);
    // Listener for messages
    const qMessages = query(collection(db, `chats/${chat.id}/messages`), orderBy('timestamp', 'asc'));
    const unsubscribeMessages = onSnapshot(qMessages, (querySnapshot) => {
      const newMessages: Message[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        newMessages.push({
          id: doc.id,
          senderId: data.senderId,
          text: data.text,
          timestamp: (data.timestamp as Timestamp)?.toDate(),
          translations: data.translations,
          replyTo: data.replyTo,
          audioUrl: data.audioUrl,
          isVoiceMessage: data.isVoiceMessage,
          status: data.status,
        });
      });
      setMessages(newMessages.filter(m => m.timestamp)); // Filter out messages without a timestamp
    });

    // Listener for typing status
    const chatDocRef = doc(db, 'chats', chat.id);
    const unsubscribeStatus = onSnapshot(chatDocRef, (doc) => {
        const data = doc.data();
        const typingStatus = data?.typingStatus;
        if (typingStatus && otherUser?.id) {
            const status = typingStatus[otherUser.id];
            switch (status) {
                case 'typing':
                    setOtherUserStatus('typing...');
                    break;
                case 'recording':
                    setOtherUserStatus('recording audio...');
                    break;
                default:
                    setOtherUserStatus('Online');
            }
        }
    });

    return () => {
        unsubscribeMessages();
        unsubscribeStatus();
    };
  }, [chat.id, otherUser?.id]);
  
  useEffect(() => {
    const markMessagesAsRead = async () => {
      if (!currentUserId || !chat.id || !otherUser?.id) return;

      const messagesRef = collection(db, `chats/${chat.id}/messages`);
      // Update status for messages sent by the other user
      const q = query(messagesRef, where('senderId', '==', otherUser.id), where('status', '!=', 'read'));
      
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) return;
      
      const batch = writeBatch(db);
      querySnapshot.forEach(doc => {
        batch.update(doc.ref, { status: 'read' });
      });

      await batch.commit();
    };

    markMessagesAsRead();
  }, [messages, chat.id, currentUserId, otherUser?.id]);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({
        top: scrollAreaRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  const updateMyTypingStatus = async (status: TypingStatus) => {
      if (!currentUserId || !chat.id) return;
      const chatDocRef = doc(db, 'chats', chat.id);
      try {
          await setDoc(chatDocRef, { 
              typingStatus: {
                  [currentUserId]: status
              }
          }, { merge: true });
      } catch (e) {
          console.error("Could not update typing status", e);
      }
  };

  const handleStartRecording = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        mediaRecorderRef.current.ondataavailable = (event) => {
          setAudioChunks((prev) => [...prev, event.data]);
        };
        mediaRecorderRef.current.start();
        setIsRecording(true);
        setRecordingTime(0);
        updateMyTypingStatus('recording');
        recordingIntervalRef.current = setInterval(() => {
          setRecordingTime(prev => prev + 1);
        }, 1000);
      } catch (err) {
        console.error("Error accessing microphone:", err);
        toast({ variant: 'destructive', title: 'Microphone Error', description: 'Could not access microphone.' });
      }
    }
  };

  const handleStopRecording = (cancelled = false) => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      if(recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      updateMyTypingStatus('idle');
      if (cancelled) {
        setAudioChunks([]);
      }
    }
  };
  
  const handleSendAudio = async () => {
    if (audioChunks.length === 0 || !currentUserId || !currentUser || !otherUser) return;
    setIsSending(true);

    const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
    const reader = new FileReader();
    reader.readAsDataURL(audioBlob);
    reader.onloadend = async () => {
      const base64Audio = reader.result as string;
      setAudioChunks([]);

      try {
        const needsTranslation = currentUser.language !== otherUser.language;
        let audioUrlToSend = base64Audio;
        let textToSend = `Voice message (${new Date(recordingTime * 1000).toISOString().substr(14, 5)})`;
        let translations = {};

        if(needsTranslation) {
          const result = await processVoiceMessage({
            audioDataUri: base64Audio,
            sourceLanguage: currentUser.languageFullName,
            targetLanguage: otherUser.languageFullName,
            gender: currentUser.gender,
          });
          audioUrlToSend = result.translatedAudioUri; // The audio for the other user is the translated one
          textToSend = result.transcript; // The "text" is the original transcript
          translations = {
            [otherUser.language]: result.transcript // For now, we store the same transcript
          }

        } else {
           // For non-translation, we still process to get a transcript
           const result = await processVoiceMessage({
            audioDataUri: base64Audio,
            sourceLanguage: currentUser.languageFullName,
            targetLanguage: currentUser.languageFullName, // Translate to same language just for STT
            gender: currentUser.gender,
           });
           textToSend = result.transcript;
           audioUrlToSend = base64Audio; // Send original audio
        }

        const newMessage: Omit<Message, 'id' | 'timestamp'> & { timestamp: any } = {
          senderId: currentUserId,
          text: textToSend, // Store original transcript as the main text
          timestamp: serverTimestamp(),
          isVoiceMessage: true,
          audioUrl: audioUrlToSend, // URL of audio (translated or original) for the recipient
          originalAudioUrl: base64Audio, // Store original audio for the sender
          translations: translations,
          status: 'sent',
        };
        await addDoc(collection(db, `chats/${chat.id}/messages`), newMessage);

      } catch (error) {
        console.error("Failed to send voice message:", error);
        toast({ variant: 'destructive', title: 'Message Error', description: 'Could not send voice message.' });
      } finally {
        setIsSending(false);
        setRecordingTime(0);
      }
    };
  };

  useEffect(() => {
    if (!isRecording && audioChunks.length > 0) {
      handleSendAudio();
    }
  }, [isRecording, audioChunks]);


  const handleSend = async () => {
    if (!input.trim() || !currentUserId || !currentUser || !otherUser) return;
    setIsSending(true);

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    updateMyTypingStatus('idle');

    const originalText = input;
    setInput('');
    
    let translatedText = originalText;
    let replyInfo = null;

    if (replyingTo) {
      // Find sender name from mock data as fallback
      const replyingToUser = mockUsers.find(u => u.id === replyingTo.senderId);
      replyInfo = {
        messageId: replyingTo.id,
        text: getMessageText(replyingTo),
        user: replyingToUser?.name || 'User'
      };
      setReplyingTo(null);
    }

    try {
       const needsTranslation = currentUser.language !== otherUser.language;
       if (needsTranslation) {
          const result = await suggestTranslation({
            text: originalText,
            sourceLanguage: currentUser.languageFullName,
            targetLanguage: otherUser.languageFullName,
          });
          translatedText = result.translation;
       }

      const newMessage: Omit<Message, 'id' | 'timestamp'> & { timestamp: any } = {
        senderId: currentUserId,
        text: originalText,
        timestamp: serverTimestamp(),
        translations: needsTranslation ? { [otherUser.language]: translatedText } : {},
        status: 'sent',
        ...(replyInfo && { replyTo: replyInfo })
      }
      
      await addDoc(collection(db, `chats/${chat.id}/messages`), newMessage);

    } catch (error) {
      console.error('Failed to send message:', error);
      toast({
        variant: 'destructive',
        title: 'Message Error',
        description: 'Could not send message.',
      });
      setInput(originalText);
    } finally {
      setIsSending(false);
    }
  };
  
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInput(e.target.value);
      
      if(typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      updateMyTypingStatus('typing');

      typingTimeoutRef.current = setTimeout(() => {
          updateMyTypingStatus('idle');
      }, 2000); // 2 seconds of inactivity
  }

  const getMessageText = (message: Message) => {
    if (message.isVoiceMessage) {
        return message.text; // Always show transcript for voice messages
    }
    // If we want to show original text, return it
    if (showOriginal[message.id]) {
      return message.text;
    }
    // If the message is from the current user, show original text
    if (message.senderId === currentUserId) {
        return message.text;
    }
    // Otherwise, show the translation for the current user's language, or fallback to original
    return message.translations?.[currentUser!.language] || message.text;
  }

  const getAudioUrl = (message: Message) => {
    // Current user always listens to the original audio they sent.
    if(message.senderId === currentUserId) {
        return message.originalAudioUrl || message.audioUrl;
    }
    // The other user listens to the audioUrl (which could be translated).
    return message.audioUrl;
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied!',
      description: 'Message copied to clipboard.',
    });
  }

  const handleDelete = async (messageId: string) => {
    try {
      await deleteDoc(doc(db, `chats/${chat.id}/messages`, messageId));
    } catch (error) {
      console.error('Failed to delete message:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not delete message.',
      });
    }
  };

  const handleReply = (message: Message) => {
    setReplyingTo(message);
  };
  
  const handleToggleOriginal = (messageId: string) => {
    setShowOriginal(prev => ({ ...prev, [messageId]: !prev[messageId] }));
  };

  const wasTranslated = (message: Message) => {
     return !message.isVoiceMessage && message.senderId !== currentUserId && currentUser && message.translations?.[currentUser.language] && message.translations?.[currentUser.language] !== message.text;
  }


  const groupedMessages = messages.reduce((acc, message) => {
    const messageDate = message.timestamp;
    const formattedDate = isMounted ? formatDate(messageDate) : '';
    if (!acc[formattedDate]) {
      acc[formattedDate] = [];
    }
    if (isMounted) {
      acc[formattedDate].push(message);
    }
    return acc;
  }, {} as { [key: string]: typeof messages });

  if (!isMounted || !otherUser || !currentUser) {
    return (
        <div className="flex items-center justify-center h-full">
            <p>Loading chat...</p>
        </div>
    )
  }
  
  return (
    <div className="flex flex-col h-full bg-[#E5DDD5]">
      <header className="flex items-center p-3 border-b border-gray-300 bg-[#F0F4F8] shadow-sm">
        <Avatar>
          <AvatarImage src={otherUser.avatar} />
          <AvatarFallback>{otherUser.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="ml-4">
          <p className="font-semibold">{otherUser.name}</p>
          <p className={cn("text-sm", otherUserStatus.startsWith('typing') || otherUserStatus.startsWith('recording') ? 'text-primary font-semibold' : 'text-muted-foreground')}>
            {otherUserStatus}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-4">
            <MoreHorizontal className="w-6 h-6 text-muted-foreground" />
        </div>
      </header>

      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-2">
          {Object.entries(groupedMessages).map(([date, dateMessages]) => (
            <div key={date}>
              <div className="flex justify-center my-2">
                 <span className="px-2 py-1 text-xs text-white bg-blue-300/70 rounded-md shadow">{date}</span>
              </div>
              <div className="space-y-2">
                {dateMessages.map((message) => {
                  const senderId = message.senderId;
                  const isCurrentUser = senderId === currentUserId;
                  // Use mockUsers as a fallback if real-time user data isn't available for old messages
                  const sender = (senderId === currentUserId ? currentUser : otherUser) || mockUsers.find(u => u.id === senderId);

                  return (
                    <div key={message.id} className={cn('flex items-end gap-2 group', isCurrentUser ? 'justify-end' : 'justify-start')}>
                       <div className={cn('flex items-center gap-2', isCurrentUser ? 'flex-row-reverse' : 'flex-row')}>
                        <div className={cn(
                          'relative max-w-xs lg:max-w-md rounded-lg p-2 shadow-sm',
                          isCurrentUser ? 'bg-[#DCF8C6]' : 'bg-white'
                        )}>
                           {message.replyTo && (
                            <div className="p-2 mb-1 text-sm border-l-2 border-primary/50 bg-black/10 rounded">
                              <p className="font-bold text-xs">{message.replyTo.user}</p>
                              <p className="text-xs opacity-80 truncate">{message.replyTo.text}</p>
                            </div>
                           )}
                           
                           {message.isVoiceMessage ? (
                             getAudioUrl(message) ? (
                                <VoiceMessagePlayer audioUrl={getAudioUrl(message)!} userAvatar={sender?.avatar}/>
                             ) : ( <p className="text-sm text-gray-500 italic">Audio processing...</p> )
                           ) : (
                             <div className="flex items-end gap-2">
                               <p className="text-sm text-gray-800 flex-1">{getMessageText(message)}</p>
                               <div className="flex items-center gap-1 self-end">
                                  <p className={cn("text-[10px]", isCurrentUser ? "text-green-900/70" : "text-muted-foreground")}>
                                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                  {isCurrentUser && <MessageStatus status={message.status} />}
                               </div>
                            </div>
                           )}

                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                               <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <MoreHorizontal className="w-4 h-4" />
                               </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align={isCurrentUser ? 'end' : 'start'}>
                               <DropdownMenuItem onClick={() => handleCopy(getMessageText(message))}>
                                  <Copy className="mr-2 h-4 w-4" />
                                  <span>Copy</span>
                               </DropdownMenuItem>
                               <DropdownMenuItem onClick={() => handleReply(message)}>
                                  <CornerUpRight className="mr-2 h-4 w-4" />
                                  <span>Reply</span>
                               </DropdownMenuItem>
                               <DropdownMenuItem>
                                  <ArrowRight className="mr-2 h-4 w-4" />
                                  <span>Forward</span>
                               </DropdownMenuItem>
                               {wasTranslated(message) && (
                                  <DropdownMenuItem onClick={() => handleToggleOriginal(message.id)}>
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                    <span>{showOriginal[message.id] ? 'Show translation' : 'View original'}</span>
                                  </DropdownMenuItem>
                               )}
                               {isCurrentUser && (
                                 <>
                                   <Separator />
                                   <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(message.id)}>
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      <span>Delete</span>
                                   </DropdownMenuItem>
                                 </>
                               )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      
      <div className="p-2 border-t bg-[#F0F4F8]">
         {replyingTo && (
            <div className="p-2 mb-2 bg-muted rounded-md flex justify-between items-center">
              <div>
                <p className="font-bold text-sm">Replying to {mockUsers.find(u => u.id === replyingTo.senderId)?.name}</p>
                <p className="text-xs text-muted-foreground truncate">{getMessageText(replyingTo)}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setReplyingTo(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
         )}
        <div className="flex items-end gap-2">
            {isRecording ? (
                <div className="flex items-center justify-between w-full bg-white rounded-full p-2 shadow-sm">
                    <Button variant="ghost" size="icon" onClick={() => handleStopRecording(true)} className="text-destructive">
                        <Trash className="h-5 w-5" />
                    </Button>
                    <div className="flex items-center gap-2 text-destructive font-mono">
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-destructive"></span>
                        </span>
                        <span>{new Date(recordingTime * 1000).toISOString().substr(14, 5)}</span>
                    </div>
                    <Button size="icon" onClick={() => handleStopRecording(false)} disabled={isSending} className="bg-primary rounded-full w-12 h-12">
                        {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                    </Button>
                </div>
            ) : (
                <>
                    <div className="flex-1 relative flex items-center">
                        <Textarea
                            placeholder="Message"
                            value={input}
                            onChange={handleInputChange}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend();
                                }
                            }}
                            disabled={isSending}
                            ref={input => input && replyingTo && input.focus()}
                            rows={1}
                            className="w-full bg-white rounded-full py-3 px-5 pr-20 min-h-0 resize-none shadow-sm"
                        />
                         <div className="absolute right-3 flex items-center gap-1">
                             <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full">
                                 <Paperclip className="w-5 h-5 text-muted-foreground" />
                             </Button>
                              <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full">
                                 <Camera className="w-5 h-5 text-muted-foreground" />
                             </Button>
                         </div>
                    </div>

                    <Button 
                        size="icon" 
                        disabled={isSending}
                        onClick={input.trim() ? handleSend : handleStartRecording} 
                        className="bg-primary text-primary-foreground rounded-full w-12 h-12 flex-shrink-0 shadow-lg"
                    >
                        {isSending ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : input.trim() ? (
                            <Send className="h-5 w-5" />
                        ) : (
                            <Mic className="h-5 w-5" />
                        )}
                    </Button>
                </>
            )}
        </div>
      </div>
    </div>
  )
}
