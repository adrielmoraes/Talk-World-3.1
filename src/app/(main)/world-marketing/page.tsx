
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { users } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Star, PlusCircle } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import type { StatusUpdate as StatusDataType } from '@/lib/data';

interface StatusUpdate extends StatusDataType {
  // Firestore might return timestamp as a different type
  timestamp: Timestamp | Date;
}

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
  const [statuses, setStatuses] = useState<StatusUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'statuses'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const fetchedStatuses: StatusUpdate[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        fetchedStatuses.push({
          id: doc.id,
          userId: data.userId,
          image: data.imageUrl, // Mapped from imageUrl
          timestamp: data.timestamp,
          caption: data.caption,
          // You can add logic for 'isSponsored' if it exists in your Firestore data
        });
      });
      setStatuses(fetchedStatuses);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const sponsoredStatuses = statuses.filter(s => s.isSponsored);
  const recentUpdates = statuses.filter(s => !s.isSponsored);

  const groupedUpdates = recentUpdates.reduce((acc, status) => {
    // In a real app, you might fetch user info from a 'users' collection using status.userId
    // For this demo, we'll try to find a matching user from our mock data.
    const user = users.find(u => u.id === status.userId) || users.find(u => u.id === '1'); // Fallback to user '1' for new statuses
    if (user) {
      if (!acc[user.id]) {
        acc[user.id] = { user, updates: [] };
      }
      acc[user.id].updates.push(status);
    }
    return acc;
  }, {} as Record<string, { user: any; updates: StatusUpdate[] }>);


  return (
    <div className="p-4 sm:p-6 bg-muted/30 min-h-full">
      <div className="max-w-4xl mx-auto space-y-8">
        
        <div className="flex justify-between items-center">
             <h1 className="text-2xl font-bold">World Marketing</h1>
             <Button asChild>
                <Link href="/status/create">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Create Status
                </Link>
             </Button>
        </div>
        
        {/* Sponsored Statuses - This part can be adapted if you have sponsored logic in Firestore */}
        {sponsoredStatuses.length > 0 && (
          <div>
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-primary">
                <Star className="w-5 h-5"/>
                Sponsored Marketing
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {/* This will only show if you have a way to mark statuses as sponsored */}
            </div>
          </div>
        )}
        
        <Separator />

        {/* Recent Updates */}
        <div>
          <h2 className="text-xl font-bold mb-4">Recent Updates</h2>
           {loading ? (
             <p className="text-muted-foreground text-center py-8">Loading updates...</p>
            ) : (
          <div className="space-y-4">
            {Object.values(groupedUpdates).length > 0 ? (
                Object.values(groupedUpdates).map(({ user, updates }) => (
                <Card key={user.id}>
                    <CardHeader>
                    <div className="flex items-center gap-3">
                        <Avatar className="h-12 w-12 border-4 border-accent">
                            <AvatarImage src={user.avatar} alt={user.name} />
                            <AvatarFallback>{user.name.substring(0,2)}</AvatarFallback>
                        </Avatar>
                        <div>
                            <CardTitle>{user.name}</CardTitle>
                            <CardDescription>{timeSince( (updates[0].timestamp as Timestamp)?.toDate() || new Date())}</CardDescription>
                        </div>
                    </div>
                    </CardHeader>
                    <CardContent>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                        {updates.map(status => (
                            <div key={status.id} className="relative aspect-[9/16] rounded-md overflow-hidden cursor-pointer group">
                            <Image
                                src={status.image}
                                alt={status.caption || `Status from ${user.name}`}
                                fill
                                className="object-cover transition-transform group-hover:scale-105"
                                data-ai-hint="lifestyle selfie"
                            />
                            </div>
                        ))}
                    </div>
                    </CardContent>
                </Card>
                ))
            ) : (
              <p className="text-muted-foreground text-center py-8">No recent updates. Why not post one?</p>
            )}
            </div>
            )}
        </div>
      </div>
    </div>
  );
}
