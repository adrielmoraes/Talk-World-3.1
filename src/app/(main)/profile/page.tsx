
'use client'

import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { marketplaceAds } from "@/lib/data";
import { Edit, Star, Camera, Save, X, Phone, Mail, Languages, Smile, User as UserIcon } from "lucide-react";
import Image from "next/image";
import { useAuth } from "@/hooks/use-auth";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";

export default function ProfilePage() {
  const { user, userData, loading, updateUserData } = useAuth();
  const { toast } = useToast();
  
  const userAds = marketplaceAds.filter(ad => ad.sellerId === userData?.id);
  
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [tempDisplayName, setTempDisplayName] = useState('');

  useEffect(() => {
    if (userData) {
      setDisplayName(userData.name);
      setTempDisplayName(userData.name);
    }
  }, [userData]);

  if (loading || !userData || !user) {
    return (
      <div className="p-4 sm:p-6">
        <Card>
          <CardHeader>
            <CardTitle>User Profile</CardTitle>
            <CardDescription>Loading profile...</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }
  
  const displayEmail = user.email || "user@example.com";
  const displayPhone = user.phoneNumber || "No phone number linked";
  const displayLanguage = userData.languageFullName;
  const displayAge = userData.age ? `${userData.age} years old` : 'Not specified';
  const displayGender = userData.gender.charAt(0).toUpperCase() + userData.gender.slice(1);


  const handleEditToggle = () => {
    if (isEditing) {
        setTempDisplayName(displayName); // Reset temp name on cancel
    }
    setIsEditing(!isEditing);
  }

  const handleSave = async () => {
    if (!tempDisplayName.trim()) {
        toast({
            variant: "destructive",
            title: "Invalid Name",
            description: "Display name cannot be empty.",
        });
        return;
    }
    await updateUserData({ name: tempDisplayName });
    setDisplayName(tempDisplayName);
    toast({
        title: "Profile Updated",
        description: "Your information has been saved successfully.",
    });
    setIsEditing(false);
  }

  return (
    <div className="p-4 sm:p-6 bg-muted/30 min-h-full">
      <Card className="max-w-4xl mx-auto">
        <CardHeader className="text-center">
            <div className="relative w-32 h-32 mx-auto">
                 <Avatar className="h-full w-full border-4 border-primary/50">
                    <AvatarImage src={user.photoURL || userData.avatar} alt={displayName} />
                    <AvatarFallback>{displayName.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <Button variant="outline" size="icon" className="absolute bottom-1 right-1 h-8 w-8 rounded-full bg-background">
                    <Camera className="h-4 w-4" />
                    <span className="sr-only">Change profile picture</span>
                </Button>
            </div>
            
            <div className="mt-4">
                {isEditing ? (
                     <Input 
                        className="text-3xl font-bold text-center w-80 mx-auto"
                        value={tempDisplayName}
                        onChange={(e) => setTempDisplayName(e.target.value)}
                    />
                ) : (
                    <CardTitle className="text-3xl font-bold">{displayName}</CardTitle>
                )}
                 {userData.rating && (
                    <div className="flex items-center gap-2 mt-3 justify-center">
                        <div className="flex items-center gap-0.5 text-yellow-500">
                          {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={`w-5 h-5 ${i < Math.round(userData.rating!) ? 'fill-current' : 'fill-muted stroke-muted-foreground'}`} />
                          ))}
                        </div>
                         <span className="text-muted-foreground text-sm font-semibold">
                            {userData.rating.toFixed(1)} 
                            <span className="font-normal"> ({userData.reviews} reviews)</span>
                         </span>
                    </div>
                )}
            </div>
        </CardHeader>
        <CardContent className="pt-6">
            <div className="border rounded-lg p-4 space-y-4">
                 <h3 className="text-lg font-semibold mb-2">User Information</h3>
                 <div className="flex items-center gap-4">
                    <Mail className="w-5 h-5 text-muted-foreground" />
                    <span className="flex-1 text-muted-foreground">{displayEmail}</span>
                 </div>
                 <Separator />
                 <div className="flex items-center gap-4">
                    <Phone className="w-5 h-5 text-muted-foreground" />
                    <span className="flex-1 text-muted-foreground">{displayPhone}</span>
                 </div>
                 <Separator />
                 <div className="flex items-center gap-4">
                    <Languages className="w-5 h-5 text-muted-foreground" />
                    <span className="flex-1 text-muted-foreground">{displayLanguage}</span>
                 </div>
                 <Separator />
                 <div className="flex items-center gap-4">
                    <UserIcon className="w-5 h-5 text-muted-foreground" />
                    <span className="flex-1 text-muted-foreground">{displayAge}</span>
                 </div>
                 <Separator />
                 <div className="flex items-center gap-4">
                    <Smile className="w-5 h-5 text-muted-foreground" />
                    <span className="flex-1 text-muted-foreground">{displayGender} Voice</span>
                 </div>
            </div>

            <div className="mt-6 flex justify-center gap-4">
                {isEditing ? (
                    <>
                         <Button onClick={handleSave}>
                            <Save className="mr-2 h-4 w-4" />
                            Save Changes
                        </Button>
                        <Button variant="ghost" onClick={handleEditToggle}>
                            <X className="mr-2 h-4 w-4" />
                            Cancel
                        </Button>
                    </>
                ) : (
                    <Button variant="outline" onClick={handleEditToggle}>
                      <Edit className="mr-2 h-4 w-4" />
                      Edit Profile
                    </Button>
                )}
            </div>

           <Separator className="my-8"/>

           <h2 className="text-2xl font-bold mb-4 text-center sm:text-left">Your Marketplace Ads</h2>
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
