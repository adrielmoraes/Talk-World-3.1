
'use client'

import Link from 'next/link'
import { chats, users } from '@/lib/data'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MessageSquarePlus } from 'lucide-react'
import ChatPanel from '@/components/chat-panel'
import { useAuth } from '@/hooks/use-auth'
import { Separator } from '@/components/ui/separator'

export default function ChatPage() {
  const { userId } = useAuth()

  // In a real app, you would have a selected chat. For the list view, we'll just show all.
  // This component will likely be split into a list and a detail view later.
  const userChats = chats.filter(chat => chat.users.includes(userId || ''))

  return (
    <div className="relative h-[calc(100vh-var(--header-height)-var(--nav-height))] bg-background">
      <div className="flex flex-col h-full">
        <nav className="flex-1 overflow-y-auto">
          <ul className="p-2 space-y-1">
            {userChats.map((chat, index) => {
              const otherUserId = chat.users.find(id => id !== userId)
              const otherUser = users.find(u => u.id === otherUserId)

              if (!otherUser) return null

              return (
                 <li key={chat.id}>
                    <Link
                      href={`/chat`} // In a real app, this would be /chat/${chat.id}
                      className='flex items-center gap-4 p-2 rounded-lg hover:bg-accent'
                    >
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={otherUser.avatar} alt={otherUser.name} />
                        <AvatarFallback>{otherUser.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 truncate">
                        <div className="flex justify-between items-center">
                            <p className="font-semibold">{otherUser.name}</p>
                            <span className="text-xs text-muted-foreground">
                                {new Date(chat.messages[chat.messages.length - 1].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {chat.messages[chat.messages.length - 1].text}
                        </p>
                      </div>
                    </Link>
                   {index < userChats.length - 1 && <Separator className="my-2 ml-16" />}
                  </li>
              )
            })}
          </ul>
        </nav>
      </div>
       <Button asChild className="absolute bottom-6 right-6 h-14 w-14 rounded-2xl shadow-lg bg-primary hover:bg-primary/90">
          <Link href="/contacts">
            <MessageSquarePlus className="w-6 h-6 text-white" />
          </Link>
      </Button>
    </div>
  )
}
