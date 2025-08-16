
'use client'

import ChatPanel from '@/components/chat-panel'
import { chats, users } from '@/lib/data'
import { useAuth } from '@/hooks/use-auth'
import { useParams, useRouter } from 'next/navigation'
import { useIsMobile } from '@/hooks/use-mobile'

// This is the page for an individual chat session.
export default function IndividualChatPage() {
  const params = useParams()
  const router = useRouter()
  const { userId, loading } = useAuth()
  const isMobile = useIsMobile()
  const chatId = params.chatId as string;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p>Loading chat...</p>
      </div>
    )
  }

  const chat = chats.find(c => c.id === chatId);

  if (!chat) {
    // If chat not found, maybe redirect to the main chat list
    if (typeof window !== 'undefined') {
        router.push('/chat');
    }
    return <div className="flex items-center justify-center h-full"><p>Chat not found.</p></div>;
  }
  
  // Ensure the current user is part of this chat
  if (!chat.users.includes(userId || '')) {
     return <div className="flex items-center justify-center h-full"><p>Access Denied.</p></div>;
  }

  // On mobile, this page will just show the ChatPanel.
  // On desktop, a layout could show the list and the panel.
  return <ChatPanel chat={chat} />;
}
