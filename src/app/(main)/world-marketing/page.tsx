
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { statuses, users } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Star, PlusCircle } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import CreateStatusForm from '@/components/create-status-form';

function timeSince(date: Date) {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) {
    return Math.floor(interval) + " years ago";
  }
  interval = seconds / 2592000;
  if (interval > 1) {
    return Math.floor(interval) + " months ago";
  }
  interval = seconds / 86400;
  if (interval > 1) {
    return Math.floor(interval) + " days ago";
  }
  interval = seconds / 3600;
  if (interval > 1) {
    return Math.floor(interval) + " hours ago";
  }
  interval = seconds / 60;
  if (interval > 1) {
    return Math.floor(interval) + " minutes ago";
  }
  return Math.floor(seconds) + " seconds ago";
}

export default function WorldMarketingPage() {
  const [isCreateStatusOpen, setIsCreateStatusOpen] = useState(false);
  const sponsoredStatuses = statuses.filter(s => s.isSponsored);
  const recentUpdates = statuses.filter(s => !s.isSponsored);

  // Group recent updates by user
  const groupedUpdates = recentUpdates.reduce((acc, status) => {
    const user = users.find(u => u.id === status.userId);
    if (user) {
      if (!acc[user.id]) {
        acc[user.id] = { user, updates: [] };
      }
      acc[user.id].updates.push(status);
    }
    return acc;
  }, {} as Record<string, { user: any; updates: any[] }>);

  return (
    <div className="p-4 sm:p-6 bg-muted/30 min-h-full">
      <div className="max-w-4xl mx-auto space-y-8">
        
        <div className="flex justify-between items-center">
             <h1 className="text-2xl font-bold">World Marketing</h1>
             <Button onClick={() => setIsCreateStatusOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Create Status
             </Button>
        </div>
        
        {/* Sponsored Statuses */}
        {sponsoredStatuses.length > 0 && (
          <div>
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-primary">
                <Star className="w-5 h-5"/>
                Sponsored Marketing
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {sponsoredStatuses.map(status => {
                const user = users.find(u => u.id === status.userId);
                return (
                  <Card key={status.id} className="overflow-hidden group cursor-pointer border-2 border-primary/50 hover:shadow-lg transition-shadow">
                    <div className="relative">
                      <Image
                        src={status.image}
                        alt={status.caption || `Status from ${user?.name}`}
                        width={300}
                        height={400}
                        className="w-full h-64 object-cover"
                        data-ai-hint="advertisement social media"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                      <div className="absolute bottom-0 left-0 p-3 text-white">
                        <div className="flex items-center gap-2 mb-1">
                          <Avatar className="h-8 w-8 border-2 border-primary">
                            <AvatarImage src={user?.avatar} alt={user?.name} />
                            <AvatarFallback>{user?.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <p className="font-semibold text-sm">{user?.name}</p>
                        </div>
                        {status.caption && <p className="text-xs">{status.caption}</p>}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
        
        <Separator />

        {/* Recent Updates */}
        <div>
          <h2 className="text-xl font-bold mb-4">Recent Updates</h2>
          <div className="space-y-4">
            {Object.values(groupedUpdates).map(({ user, updates }) => (
              <Card key={user.id}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                     <Avatar className="h-12 w-12 border-4 border-accent">
                        <AvatarImage src={user.avatar} alt={user.name} />
                        <AvatarFallback>{user.name.substring(0,2)}</AvatarFallback>
                     </Avatar>
                     <div>
                        <CardTitle>{user.name}</CardTitle>
                        <CardDescription>{timeSince(updates[updates.length - 1].timestamp)}</CardDescription>
                     </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                     {updates.map(status => (
                        <div key={status.id} className="relative aspect-[9/16] rounded-md overflow-hidden cursor-pointer group">
                           <Image
                            src={status.image}
                            alt={`Status from ${user.name}`}
                            layout="fill"
                            className="object-cover transition-transform group-hover:scale-105"
                            data-ai-hint="lifestyle selfie"
                           />
                        </div>
                     ))}
                  </div>
                </CardContent>
              </Card>
            ))}
            {recentUpdates.length === 0 && (
                 <p className="text-muted-foreground text-center py-8">No recent updates from your contacts.</p>
            )}
          </div>
        </div>
      </div>
      
      <Dialog open={isCreateStatusOpen} onOpenChange={setIsCreateStatusOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Create a new Status</DialogTitle>
                <DialogDescription>
                    Upload an image and write a caption. Your status will be visible for 24 hours.
                </DialogDescription>
            </DialogHeader>
            <CreateStatusForm onStatusPosted={() => setIsCreateStatusOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
