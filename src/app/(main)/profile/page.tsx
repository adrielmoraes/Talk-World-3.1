
'use client'

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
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
      <div className="p-4 sm:p-6">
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
    <div className="p-4 sm:p-6 bg-muted/30 min-h-full">
      <Card className="max-w-4xl mx-auto">
        <CardHeader className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
          <Avatar className="h-28 w-28 border-4 border-primary/50">
            <AvatarImage src={authUser.photoURL || user.avatar} alt={displayName} />
            <AvatarFallback>{displayName.substring(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <CardTitle className="text-3xl font-bold">{displayName}</CardTitle>
            <CardDescription className="text-base mt-1">{displayEmail}</CardDescription>
            {user.rating && (
                <div className="flex items-center gap-2 mt-3 justify-center sm:justify-start">
                    <div className="flex items-center gap-0.5 text-yellow-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-5 h-5 ${i < Math.round(user.rating!) ? 'fill-current' : 'fill-muted stroke-muted-foreground'}`} />
                      ))}
                    </div>
                     <span className="text-muted-foreground text-sm font-semibold">
                        {user.rating.toFixed(1)} 
                        <span className="font-normal"> ({user.reviews} reviews)</span>
                     </span>
                </div>
            )}
          </div>
           <Button variant="outline" size="sm" className="mt-4 sm:mt-0 sm:ml-auto">
              <Edit className="mr-2 h-4 w-4" />
              Edit Profile
            </Button>
        </CardHeader>
        <CardContent className="pt-6">
           <h2 className="text-2xl font-bold mb-4">Your Marketplace Ads</h2>
            {userAds.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {userAds.map(ad => (
                  <Card key={ad.id} className="overflow-hidden group">
                     <div className="overflow-hidden">
                        <Image
                          src={ad.image}
                          alt={ad.title}
                          width={300}
                          height={200}
                          className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-300"
                          data-ai-hint={ad.title.split(' ').slice(0, 2).join(' ').toLowerCase()}
                        />
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold truncate">{ad.title}</h3>
                      <p className="text-lg font-bold text-primary">${ad.price.toFixed(2)}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-muted/50 rounded-lg border-2 border-dashed">
                <p className="text-muted-foreground font-medium">You haven't posted any ads yet.</p>
                 <Button variant="link" className="mt-2">Post your first ad</Button>
              </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
