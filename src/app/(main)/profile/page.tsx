
'use client'

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { marketplaceAds, users } from "@/lib/data";
import { Edit, Star } from "lucide-react";
import Image from "next/image";
import { useAuth } from "@/hooks/use-auth";

export default function ProfilePage() {
  const { userId } = useAuth();
  const user = users.find(u => u.id === userId); // Find user from mock data by auth ID
  const userAds = marketplaceAds.filter(ad => ad.sellerId === userId);

  // Fallback for users not in mock data
  if (!user) {
    return (
      <div className="p-4 sm:p-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>User Profile</CardTitle>
            <CardDescription>Could not find user details. This might be a new user not in the mock data.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-start gap-4">
          <Avatar className="h-24 w-24">
            <AvatarImage src={user.avatar} alt={user.name} />
            <AvatarFallback>{user.name.substring(0, 2)}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <CardTitle className="text-3xl">{user.name}</CardTitle>
            <CardDescription>john.doe@example.com</CardDescription>
            {user.rating && (
                <div className="flex items-center gap-2 mt-2 text-yellow-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-5 h-5 ${i < Math.round(user.rating!) ? 'fill-current' : 'fill-muted stroke-muted-foreground'}`} />
                    ))}
                     <span className="text-muted-foreground text-sm ml-2">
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
                  <Card key={ad.id}>
                    <Image
                      src={ad.image}
                      alt={ad.title}
                      width={300}
                      height={200}
                      className="w-full h-40 object-cover rounded-t-lg"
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
              <p className="text-muted-foreground">You have not posted any ads yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
