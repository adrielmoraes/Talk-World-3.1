
'use client'

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { marketplaceAds, users } from "@/lib/data";
import { Edit, Star } from "lucide-react";
import Image from "next/image";
import { useAuth } from "@/hooks/use-auth";

export default function ProfilePage() {
  const { user: authUser } = useAuth();
  // For the demo, we associate the first mock user (id: '1') with the logged-in Firebase user.
  // In a real app, you'd fetch a user profile from Firestore using authUser.uid.
  const user = users.find(u => u.id === '1'); 
  const userAds = marketplaceAds.filter(ad => ad.sellerId === user?.id);

  // Fallback for users not in mock data or if authUser is not available
  if (!user || !authUser) {
    return (
      <div className="p-4 sm:p-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>User Profile</CardTitle>
            <CardDescription>Could not find user details or you are not logged in.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }
  
  // Use authUser displayName or email if available
  const displayName = authUser.displayName || user.name;
  const displayEmail = authUser.email || "user@example.com";


  return (
    <div className="p-4 sm:p-6 space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-start gap-4">
          <Avatar className="h-24 w-24 border-2 border-primary">
            <AvatarImage src={authUser.photoURL || user.avatar} alt={displayName} />
            <AvatarFallback>{displayName.substring(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <CardTitle className="text-3xl">{displayName}</CardTitle>
            <CardDescription className="text-base">{displayEmail}</CardDescription>
            {user.rating && (
                <div className="flex items-center gap-2 mt-2">
                    <div className="flex items-center gap-0.5 text-yellow-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-5 h-5 ${i < Math.round(user.rating!) ? 'fill-current' : 'fill-muted stroke-muted-foreground'}`} />
                      ))}
                    </div>
                     <span className="text-muted-foreground text-sm ml-1">
                        {user.rating.toFixed(1)} ({user.reviews} reviews)
                     </span>
                </div>
            )}
            <Button variant="outline" size="sm" className="mt-4">
              <Edit className="mr-2 h-4 w-4" />
              Edit Profile
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 mt-4">
            <h2 className="text-xl font-semibold">Your Marketplace Ads</h2>
            {userAds.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {userAds.map(ad => (
                  <Card key={ad.id} className="overflow-hidden">
                     <Image
                      src={ad.image}
                      alt={ad.title}
                      width={300}
                      height={200}
                      className="w-full h-40 object-cover"
                      data-ai-hint={ad.title.split(' ').slice(0, 2).join(' ').toLowerCase()}
                    />
                    <CardContent className="p-4">
                      <h3 className="font-semibold">{ad.title}</h3>
                      <p className="text-lg font-bold text-primary">${ad.price.toFixed(2)}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 bg-muted/50 rounded-lg">
                <p className="text-muted-foreground">You have not posted any ads yet.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
