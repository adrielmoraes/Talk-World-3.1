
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
import type { StatusUpdate as StatusDataType, User } from '@/lib/data';
import { useAuth } from '@/hooks/use-auth';
import StatusViewer from '@/components/status-viewer';

interface StatusUpdate extends Omit<StatusDataType, 'timestamp'> {
  timestamp: Timestamp | Date;
}

interface StatusGroup {
  user: User;
  updates: StatusUpdate[];
}

export default function WorldMarketingPage() {
  const [statuses, setStatuses] = useState<StatusUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const { userId } = useAuth();
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [statusGroups, setStatusGroups] = useState<StatusGroup[]>([]);
  const [activeStatusIndex, setActiveStatusIndex] = useState(0);

  useEffect(() => {
    const q = query(collection(db, 'statuses'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const fetchedStatuses: StatusUpdate[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const statusTimestamp = (data.timestamp as Timestamp)?.toDate() || new Date();
        if (statusTimestamp > twentyFourHoursAgo || data.isSponsored) {
            fetchedStatuses.push({
              id: doc.id,
              userId: data.userId,
              mediaUrl: data.mediaUrl,
              timestamp: statusTimestamp,
              type: data.type,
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

  useEffect(() => {
     const grouped = statuses.reduce((acc, status) => {
        const user = users.find(u => u.id === status.userId) || users.find(u => u.id === '1');
        if (user) {
            if (!acc[user.id]) {
                acc[user.id] = { user, updates: [] };
            }
            // Sort updates by timestamp ascending for correct viewing order
            acc[user.id].updates.push(status);
        }
        return acc;
    }, {} as Record<string, StatusGroup>);

    Object.values(grouped).forEach(group => {
      group.updates.sort((a,b) => ((a.timestamp as unknown) as Date).getTime() - ((b.timestamp as unknown) as Date).getTime());
    });
    
    // Find the logged-in user's status group
    const myStatusGroup = Object.values(grouped).find(g => g.user.id === userId);
    
    // Filter out the logged-in user's status to re-insert it at the beginning
    const otherStatuses = Object.values(grouped).filter(g => g.user.id !== userId);

    const finalGroups = [];
    if(myStatusGroup) {
      finalGroups.push(myStatusGroup);
    }
    finalGroups.push(...otherStatuses);
    
    setStatusGroups(finalGroups);

  }, [statuses, userId]);


  const openStatusViewer = (startIndex: number) => {
    setActiveStatusIndex(startIndex);
    setIsViewerOpen(true);
  }

  const myStatusGroup = statusGroups.find(g => g.user.id === userId);

  return (
    <div className="relative min-h-[calc(100vh-var(--header-height))] bg-background">
      <div className="p-4 space-y-6">
        <div>
          <h2 className="text-xl font-bold mb-2">Status</h2>
          <div className="flex items-start space-x-3 overflow-x-auto pb-4">
             <div className="flex-shrink-0 w-32 text-center cursor-pointer">
                {myStatusGroup ? (
                     <div
                        onClick={() => openStatusViewer(0)}
                        className="relative w-32 h-52 rounded-lg overflow-hidden bg-muted flex items-center justify-center group"
                      >
                         <Image
                            src={myStatusGroup.updates[myStatusGroup.updates.length-1].mediaUrl}
                            alt="My Status"
                            fill
                            className="object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute bottom-2 right-2 bg-primary text-primary-foreground rounded-full p-1.5 border-2 border-background">
                            <Camera className="w-4 h-4" />
                        </div>
                    </div>
                ) : (
                    <Link href="/status/create?mode=photo">
                        <div className="relative w-32 h-52 rounded-lg overflow-hidden bg-muted flex items-center justify-center group">
                             <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors"></div>
                             <div className="absolute bottom-2 right-2 bg-primary text-primary-foreground rounded-full p-1.5 border-2 border-background">
                                <Camera className="w-4 h-4" />
                            </div>
                        </div>
                    </Link>
                )}
                 <p className="mt-1 text-sm font-medium">My status</p>
            </div>


            {statusGroups.filter(g => g.user.id !== userId).map((group, index) => {
                 const { user, updates } = group;
                 const latestUpdate = updates[updates.length - 1]; // get latest for thumbnail
                 const ringColor = latestUpdate.isSponsored ? 'ring-yellow-500' : 'ring-primary';
                 const userIndex = myStatusGroup ? index + 1 : index;

                 return (
                     <div
                        key={user.id}
                        onClick={() => openStatusViewer(userIndex)}
                        className="flex-shrink-0 w-32 text-center cursor-pointer"
                      >
                        <div className={`relative w-32 h-52 rounded-lg overflow-hidden ring-2 ring-offset-2 ring-offset-background ${ringColor} group`}>
                             <Image
                                src={latestUpdate.mediaUrl}
                                alt={`Status from ${user.name}`}
                                fill
                                className="object-cover group-hover:scale-105 transition-transform"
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

        <div className="pt-4">
            <h2 className="text-xl font-bold mb-2">Channels</h2>
            <div className="text-center py-10 bg-muted/50 rounded-lg">
                <p className="text-muted-foreground">Channels feature coming soon.</p>
            </div>
        </div>
      </div>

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

       {isViewerOpen && (
        <StatusViewer
          statusGroups={statusGroups}
          initialGroupIndex={activeStatusIndex}
          onClose={() => setIsViewerOpen(false)}
        />
      )}
    </div>
  );
}
