
'use client'

import { useState, useEffect, useRef } from 'react'
import type { Chat, Message } from '@/lib/data'
import { users } from '@/lib/data'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import { Button } from './ui/button'
import { Textarea } from './ui/textarea'
import { Paperclip, Send, Languages, Sparkles, Loader2, Info, MoreHorizontal, Copy, Trash2, CornerUpRight, ArrowRight, X, RefreshCw } from 'lucide-react'
import { suggestTranslation } from '@/ai/flows/real-time-translation-suggestions'
import { useToast } from '@/hooks/use-toast'
import { ScrollArea } from './ui/scroll-area'
import { Separator } from './ui/separator'
import { db } from '@/lib/firebase'
import { collection, addDoc, query, orderBy, onSnapshot, Timestamp, doc, deleteDoc, serverTimestamp } from 'firebase/firestore'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu'


interface ChatPanelProps {
  chat: Chat
}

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

export default function ChatPanel({ chat }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [showOriginal, setShowOriginal] = useState<Record<string, boolean>>({});
  const { toast } = useToast()
  const [isMounted, setIsMounted] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  
  const currentUserId = '1'
  const currentUser = users.find(u => u.id === currentUserId)!
  const otherUser = users.find(u => u.id === chat.users.find(id => id !== currentUserId))!

  useEffect(() => {
    setIsMounted(true);
    const q = query(collection(db, `chats/${chat.id}/messages`), orderBy('timestamp', 'asc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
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
        });
      });
      setMessages(newMessages.filter(m => m.timestamp)); // Filter out messages without a timestamp
    });

    return () => unsubscribe();
  }, [chat.id]);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({
        top: scrollAreaRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);


  const handleSend = async () => {
    if (!input.trim()) return;
    setIsSending(true);

    const originalText = input;
    setInput('');
    
    let translatedText = originalText;
    let replyInfo = null;

    if (replyingTo) {
      const replyingToUser = users.find(u => u.id === replyingTo.senderId);
      replyInfo = {
        messageId: replyingTo.id,
        text: getMessageText(replyingTo),
        user: replyingToUser?.name || 'User'
      };
      setReplyingTo(null);
    }

    try {
       if (currentUser.language !== otherUser.language) {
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
        translations: {
          [otherUser.language]: translatedText,
        },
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
  
  const getMessageText = (message: Message) => {
    // If we want to show original text, return it
    if (showOriginal[message.id]) {
      return message.text;
    }
    // If the message is from the current user, show original text
    if (message.senderId === currentUser.id) {
        return message.text;
    }
    // Otherwise, show the translation for the current user's language, or fallback to original
    return message.translations?.[currentUser.language] || message.text;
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
     return message.senderId !== currentUser.id && message.translations?.[currentUser.language] && message.translations?.[currentUser.language] !== message.text;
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

  if (!isMounted) {
    return null;
  }

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center p-4 border-b">
        <Avatar>
          <AvatarImage src={otherUser.avatar} />
          <AvatarFallback>{otherUser.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="ml-4">
          <p className="font-semibold">{otherUser.name}</p>
          <p className="text-sm text-muted-foreground">Online</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Languages className="w-5 h-5 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                        <p className="text-sm">
                            {currentUser.name} ({currentUser.languageFullName}) to {otherUser.name} ({otherUser.languageFullName})
                        </p>
                         <p className="text-xs text-muted-foreground">Messages are translated automatically.</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
            <Info className="w-5 h-5 text-muted-foreground" />
        </div>
      </header>

      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {Object.entries(groupedMessages).map(([date, dateMessages]) => (
            <div key={date}>
              <div className="flex items-center my-4">
                <Separator className="flex-1" />
                <span className="px-4 text-xs text-muted-foreground bg-background">{date}</span>
                <Separator className="flex-1" />
              </div>
              <div className="space-y-4">
                {dateMessages.map((message) => {
                  const sender = users.find(u => u.id === message.senderId)!
                  const isCurrentUser = message.senderId === currentUserId

                  return (
                    <div key={message.id} className={cn('flex items-end gap-2 group', isCurrentUser ? 'justify-end' : 'justify-start')}>
                       {!isCurrentUser && (
                         <Avatar className="h-8 w-8">
                           <AvatarImage src={sender.avatar} />
                           <AvatarFallback>{sender.name.charAt(0)}</AvatarFallback>
                         </Avatar>
                      )}
                      
                       <div className={cn('flex items-center gap-2', isCurrentUser ? 'flex-row-reverse' : 'flex-row')}>
                        <div className={cn(
                          'relative max-w-xs lg:max-w-md rounded-xl p-3',
                          isCurrentUser ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-card text-card-foreground rounded-bl-none'
                        )}>
                           {message.replyTo && (
                            <div className="p-2 mb-2 text-sm border-l-2 border-primary-foreground/50 bg-primary-foreground/20 rounded">
                              <p className="font-bold text-xs">{message.replyTo.user}</p>
                              <p className="text-xs opacity-80 truncate">{message.replyTo.text}</p>
                            </div>
                           )}
                          <p className="text-sm">{getMessageText(message)}</p>
                          <p className={cn("text-xs mt-1", isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground")}>
                            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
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

                       {isCurrentUser && (
                         <Avatar className="h-8 w-8">
                           <AvatarImage src={sender.avatar} />
                           <AvatarFallback>{sender.name.charAt(0)}</AvatarFallback>
                         </Avatar>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      
      <div className="p-4 border-t">
         {replyingTo && (
            <div className="p-2 mb-2 bg-muted rounded-md flex justify-between items-center">
              <div>
                <p className="font-bold text-sm">Replying to {users.find(u => u.id === replyingTo.senderId)?.name}</p>
                <p className="text-xs text-muted-foreground truncate">{getMessageText(replyingTo)}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setReplyingTo(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
         )}
        <div className="relative">
          <Textarea
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={1}
            className="pr-24 min-h-0 resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            disabled={isSending}
            ref={input => input && replyingTo && input.focus()}
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <Button variant="ghost" size="icon">
              <Paperclip className="h-4 w-4" />
            </Button>
            <Button size="icon" onClick={handleSend} disabled={!input.trim() || isSending}>
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-primary" />
            <span>
                Messages will be automatically translated to {otherUser.languageFullName}.
            </span>
        </div>
      </div>
    </div>
  )
