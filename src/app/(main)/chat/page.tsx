'use client'

import Link from 'next/link'
import { chats, users } from '@/lib/data'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import ChatPanel from '@/components/chat-panel'
import { useAuth } from '@/hooks/use-auth'

export default function ChatPage() {
  const { userId } = useAuth()
  const activeChatId = '1' // Simulate an active chat
  const activeChat = chats.find(c => c.id === activeChatId)

  // Get chats where the current user is a participant
  const userChats = chats.filter(chat => chat.users.includes(userId || ''))

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <div className="hidden md:flex flex-col w-80 lg:w-96 border-r">
        <div className="p-4 border-b">
          <form>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input type="search" placeholder="Search chats..." className="pl-8" />
            </div>
          </form>
        </div>
        <nav className="flex-1 overflow-y-auto">
          <ul className="p-2 space-y-1">
            {userChats.map(chat => {
              const otherUserId = chat.users.find(id => id !== userId)
              const otherUser = users.find(u => u.id === otherUserId)

              if (!otherUser) return null

              return (
                <li key={chat.id}>
                  <Link
                    href={`/chat`} // In a real app, this would be /chat/${chat.id}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:bg-accent hover:text-accent-foreground',
                      chat.id === activeChatId && 'bg-accent text-accent-foreground'
                    )}
                  >
                    <Avatar>
                      <AvatarImage src={otherUser.avatar} alt={otherUser.name} />
                      <AvatarFallback>{otherUser.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 truncate">
                      <p className="font-medium">{otherUser.name}</p>
                      <p className="text-sm text-muted-foreground truncate">
                        {chat.messages[chat.messages.length - 1].text}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(chat.messages[chat.messages.length - 1].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
      <div className="flex-1 flex flex-col">
        {activeChat ? (
          <ChatPanel chat={activeChat} />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-muted-foreground">Select a chat to start messaging</p>
          </div>
        )}
      </div>
    </div>
  )
}
