
'use client'

import { useState, useEffect, useRef } from 'react'
import type { Chat, Message } from '@/lib/data'
import { users } from '@/lib/data'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import { Button } from './ui/button'
import { Textarea } from './ui/textarea'
import { Paperclip, Send, Languages, Sparkles, Loader2, Check } from 'lucide-react'
import { suggestTranslation, SuggestTranslationOutput } from '@/ai/flows/real-time-translation-suggestions'
import { useToast } from '@/hooks/use-toast'
import { ScrollArea } from './ui/scroll-area'
import { Card, CardContent } from './ui/card'
import { Separator } from './ui/separator'
import { db } from '@/lib/firebase'
import { collection, addDoc, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from './ui/dropdown-menu'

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

const languages = [
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'ja', name: 'Japanese' },
]

export default function ChatPanel({ chat }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [translation, setTranslation] = useState<SuggestTranslationOutput | null>(null)
  const [isTranslating, setIsTranslating] = useState(false)
  const { toast } = useToast()
  const [isMounted, setIsMounted] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [targetLanguage, setTargetLanguage] = useState('es');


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
          timestamp: (data.timestamp as Timestamp).toDate(),
        });
      });
      setMessages(newMessages);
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

  const currentUserId = '1'
  const otherUser = users.find(u => u.id === chat.users.find(id => id !== currentUserId))!

  const handleTranslate = async () => {
    if (!input.trim()) return;
    setIsTranslating(true);
    setTranslation(null);
    try {
        const targetLangName = languages.find(l => l.code === targetLanguage)?.name || 'Spanish'
      const result = await suggestTranslation({
        text: input,
        sourceLanguage: 'English',
        targetLanguage: targetLangName,
      });
      setTranslation(result);
    } catch (error) {
      console.error('Translation failed:', error);
      toast({
        variant: 'destructive',
        title: 'Translation Error',
        description: 'Could not get translation suggestion.',
      });
    } finally {
      setIsTranslating(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const newMessage = {
      senderId: currentUserId,
      text: input,
      timestamp: new Date(),
    }
    await addDoc(collection(db, `chats/${chat.id}/messages`), newMessage);
    setInput('');
    setTranslation(null);
  };

  const useSuggestion = () => {
    if (translation) {
      setInput(translation.translation);
      setTranslation(null);
    }
  };
  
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
                    <div key={message.id} className={cn('flex items-end gap-2', isCurrentUser ? 'justify-end' : 'justify-start')}>
                      {!isCurrentUser && (
                         <Avatar className="h-8 w-8">
                           <AvatarImage src={sender.avatar} />
                           <AvatarFallback>{sender.name.charAt(0)}</AvatarFallback>
                         </Avatar>
                      )}
                      <div className={cn(
                        'max-w-xs lg:max-w-md rounded-xl p-3',
                        isCurrentUser ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-card text-card-foreground rounded-bl-none'
                      )}>
                        <p className="text-sm">{message.text}</p>
                        <p className={cn("text-xs mt-1", isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground")}>
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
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
        {translation && (
          <Card className="mb-2 bg-accent/20">
            <CardContent className="p-3">
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <span>Suggestion: <span className="text-foreground font-medium">{translation.translation}</span></span>
              </p>
              <Button size="sm" variant="link" className="p-0 h-auto" onClick={useSuggestion}>Use Suggestion</Button>
            </CardContent>
          </Card>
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
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" disabled={isTranslating}>
                        {isTranslating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    {languages.map(lang => (
                        <DropdownMenuItem key={lang.code} onSelect={() => setTargetLanguage(lang.code)}>
                             <div className="w-4">
                                {targetLanguage === lang.code && <Check className="h-4 w-4" />}
                            </div>
                            <span>{lang.name}</span>
                        </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleTranslate} disabled={!input.trim()}>
                        <Sparkles className="mr-2 h-4 w-4" />
                        <span>Translate</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="ghost" size="icon">
              <Paperclip className="h-4 w-4" />
            </Button>
            <Button size="icon" onClick={handleSend} disabled={!input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
