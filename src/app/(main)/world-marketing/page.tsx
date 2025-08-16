
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { users } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Camera, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import type { StatusUpdate as StatusDataType } from '@/lib/data';
import { useAuth } from '@/hooks/use-auth';

interface StatusUpdate extends StatusDataType {
  timestamp: Timestamp | Date;
}

function timeSince(date: Date) {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + " years ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + " months ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + " days ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + " hours ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + " minutes ago";
  return Math.floor(seconds) + " seconds ago";
}

export default function WorldMarketingPage() {
  const [statuses, setStatuses] = useState<StatusUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const { userId } = useAuth();

  useEffect(() => {
    const q = query(collection(db, 'statuses'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const fetchedStatuses: StatusUpdate[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        // Simple filter for 24 hours
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const statusTimestamp = (data.timestamp as Timestamp)?.toDate() || new Date();
        if (statusTimestamp > twentyFourHoursAgo || data.isSponsored) { // Sponsored statuses don't expire in 24h
            fetchedStatuses.push({
              id: doc.id,
              userId: data.userId,
              image: data.imageUrl,
              timestamp: data.timestamp,
              caption: data.caption,
              isSponsored: data.isSponsored,
            });
        }
      });
      setStatuses(fetchedStatuses);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const groupedUpdates = statuses.reduce((acc, status) => {
    const user = users.find(u => u.id === status.userId) || users.find(u => u.id === '1');
    if (user) {
      if (!acc[user.id]) {
        acc[user.id] = { user, updates: [] };
      }
      acc[user.id].updates.push(status);
    }
    return acc;
  }, {} as Record<string, { user: any; updates: StatusUpdate[] }>);
  
  const myStatus = userId ? groupedUpdates[userId] : null;
  const otherStatuses = Object.values(groupedUpdates).filter(g => g.user.id !== userId);

  return (
    <div className="relative min-h-[calc(100vh-3.5rem)] bg-background">
      <div className="p-4 space-y-6">
        <div>
          <h2 className="text-xl font-bold mb-2">Status</h2>
          <div className="flex space-x-3 overflow-x-auto pb-4">
             <Link href="/status/create?mode=photo">
                <div className="flex-shrink-0 w-32 text-center">
                    <div className="relative w-32 h-52 rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                        {myStatus ? (
                             <Image
                                src={myStatus.updates[0].image}
                                alt="My Status"
                                fill
                                className="object-cover"
                            />
                        ) : (
                             <div className="w-full h-full bg-muted"></div>
                        )}

                        <div className="absolute bottom-2 right-2 bg-primary text-primary-foreground rounded-full p-1.5 border-2 border-background">
                            <Camera className="w-4 h-4" />
                        </div>
                    </div>
                     <p className="mt-1 text-sm font-medium">My status</p>
                </div>
            </Link>

            {otherStatuses.map(({ user, updates }) => {
                 const latestUpdate = updates[0];
                 const ringColor = latestUpdate.isSponsored ? 'ring-yellow-500' : 'ring-green-500';

                 return (
                     <div key={user.id} className="flex-shrink-0 w-32 text-center">
                        <div className={`relative w-32 h-52 rounded-lg overflow-hidden ring-2 ring-offset-2 ${ringColor}`}>
                             <Image
                                src={latestUpdate.image}
                                alt={`Status from ${user.name}`}
                                fill
                                className="object-cover"
                            />
                             <Avatar className={`absolute top-2 left-2 w-8 h-8 border-2 ${ringColor}`}>
                                 <AvatarImage src={user.avatar} />
                                 <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                             </Avatar>
                        </div>
                         <p className="mt-1 text-sm font-medium truncate">{user.name}</p>
                         {latestUpdate.isSponsored && <p className="text-xs text-yellow-600 font-semibold">Sponsored</p>}
                     </div>
                 );
            })}
            
            {loading && (
                 <div className="flex-shrink-0 w-32 text-center">
                    <div className="w-32 h-52 bg-muted rounded-lg animate-pulse"></div>
                     <div className="mt-1 h-4 bg-muted rounded w-3/4 mx-auto animate-pulse"></div>
                 </div>
            )}
          </div>
        </div>

        {/* This would be the channels section */}
        <div className="pt-4">
            <h2 className="text-xl font-bold mb-2">Channels</h2>
            <div className="text-center py-10 bg-muted/50 rounded-lg">
                <p className="text-muted-foreground">Channels feature coming soon.</p>
            </div>
        </div>
      </div>

       {/* Floating Action Buttons */}
       <div className="absolute bottom-6 right-6 flex flex-col items-center gap-3">
             <Button asChild variant="secondary" size="icon" className="rounded-2xl shadow-lg w-12 h-12">
                <Link href="/status/create?mode=text">
                    <Pencil className="w-6 h-6" />
                </Link>
            </Button>
            <Button asChild size="icon" className="rounded-2xl w-14 h-14 shadow-lg bg-primary hover:bg-primary/90">
                <Link href="/status/create?mode=camera">
                    <Camera className="w-6 h-6 text-white" />
                </Link>
            </Button>
       </div>
    </div>
  );
}
