
'use client'

import { useState, useRef, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Camera } from "lucide-react";
import { auth, storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { updateProfile } from "firebase/auth";
import { users } from "@/lib/data";

const profileSetupSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  avatarFile: z.any().optional(),
});

type ProfileSetupValues = z.infer<typeof profileSetupSchema>;

export default function ProfileSetupPage() {
  const { user, userId, updateUserData } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProfileSetupValues>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
      name: user?.displayName || "",
    },
  });

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      form.setValue("avatarFile", file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: ProfileSetupValues) => {
    if (!userId || !auth.currentUser) {
      toast({ variant: 'destructive', title: 'Error', description: 'No user session found.' });
      return;
    }
    setIsLoading(true);

    try {
      let avatarUrl = user?.photoURL || `https://placehold.co/100x100.png?text=${data.name.charAt(0)}`;
      const avatarFile = data.avatarFile as File | undefined;

      if (avatarFile) {
        const storageRef = ref(storage, `avatars/${userId}/${avatarFile.name}`);
        const snapshot = await uploadBytes(storageRef, avatarFile);
        avatarUrl = await getDownloadURL(snapshot.ref);
      }

      // Update Firebase Auth user profile
      await updateProfile(auth.currentUser, {
        displayName: data.name,
        photoURL: avatarUrl
      });
      
      const defaultLanguageUser = users.find(u => u.language === 'en');

      // Update user data in Firestore, ensuring all required fields are present
      await updateUserData({
        id: userId, // Ensure the ID is being set
        name: data.name,
        avatar: avatarUrl,
        language: defaultLanguageUser?.language || 'en',
        languageFullName: defaultLanguageUser?.languageFullName || 'English',
        gender: defaultLanguageUser?.gender || 'unspecified',
      });

      toast({
        title: "Profile Created!",
        description: "Welcome to Talk World!",
      });
      
      router.push('/chat');

    } catch (error) {
      console.error("Profile setup failed:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to set up profile.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md shadow-lg rounded-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Set Up Your Profile</CardTitle>
          <CardDescription>
            Choose your display name and profile picture.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="flex justify-center">
                <div className="relative cursor-pointer" onClick={handleAvatarClick}>
                  <Avatar className="h-32 w-32 border-4 border-muted">
                    <AvatarImage src={avatarPreview || user?.photoURL || undefined} alt="Avatar" />
                    <AvatarFallback className="text-4xl">
                      {form.watch("name")?.charAt(0).toUpperCase() || <Camera className="h-12 w-12 text-muted-foreground"/>}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute bottom-1 right-1 bg-primary text-primary-foreground p-2 rounded-full">
                    <Camera className="h-4 w-4" />
                  </div>
                </div>
                <FormField
                  control={form.control}
                  name="avatarFile"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          ref={fileInputRef}
                          onChange={handleFileChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Your name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full text-lg h-12" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  "Save and Continue"
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
