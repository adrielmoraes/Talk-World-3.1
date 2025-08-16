
'use client';

import { users } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MessageSquare, Phone, PhoneCall, Video } from 'lucide-react';
import Link from 'next/link';
import { Separator } from '@/components/ui/separator';

export default function ContactsPage() {
  return (
    <div className="p-4 sm:p-6 relative h-[calc(100vh-var(--header-height)-var(--nav-height))]">
      <Card>
        <CardHeader>
          <CardTitle>My Contacts</CardTitle>
          <CardDescription>
            Start a conversation or a call with your contacts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {users.filter(u => u.id !== '1').map((user, index) => (
              <div key={user.id}>
                <div className="flex items-center gap-4 py-2">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback>{user.name.substring(0, 2)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{user.name}</h3>
                    <p className="text-sm text-muted-foreground">Available</p>
                  </div>
                  <div className="flex gap-2">
                     <Button asChild variant="outline" size="icon" className="h-10 w-10">
                      <Link href="/chat">
                        <MessageSquare className="h-5 w-5" />
                        <span className="sr-only">Chat</span>
                      </Link>
                    </Button>
                     <Button asChild variant="outline" size="icon" className="h-10 w-10">
                      <Link href={`/video-call/${user.id}`}>
                        <Video className="h-5 w-5" />
                        <span className="sr-only">Video Call</span>
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="icon" className="h-10 w-10">
                      <Link href={`/call/${user.id}`}>
                        <Phone className="h-5 w-5" />
                        <span className="sr-only">Voice Call</span>
                      </Link>
                    </Button>
                  </div>
                </div>
                {index < users.length - 2 && <Separator />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
        <Button asChild className="absolute bottom-6 right-6 h-14 w-14 rounded-2xl shadow-lg bg-primary hover:bg-primary/90">
            <Link href="#">
                <PhoneCall className="w-6 h-6 text-white" />
            </Link>
        </Button>
    </div>
  );
}
