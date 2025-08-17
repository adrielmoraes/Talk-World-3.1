
'use client'

import { useState, useRef, ChangeEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Camera } from "lucide-react";
import { auth, storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { updateProfile } from "firebase/auth";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { users as mockUsers } from "@/lib/data";

const profileSetupSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  avatarFile: z.any().optional(),
  language: z.string({ required_error: "Please select your primary language." }),
  gender: z.enum(['male', 'female', 'unspecified'], { required_error: "Please select a gender."}),
  age: z.coerce.number().min(13, { message: "You must be at least 13 years old."}).max(120, { message: "Please enter a valid age."}),
});

type ProfileSetupValues = z.infer<typeof profileSetupSchema>;

const languageOptions = mockUsers.map(u => ({ value: u.language, label: u.languageFullName }))
  .filter((value, index, self) => self.findIndex(t => t.value === value.value) === index);


export default function ProfileSetupPage() {
  const { user, loading: authLoading, userData, userDataLoading, updateUserData } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProfileSetupValues>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
      name: "",
      gender: "unspecified",
    },
  });
  
  // If user data already exists, redirect them away from setup
  useEffect(() => {
    // This effect ensures that if a user with a profile somehow lands here, they are sent away.
    if (!authLoading && !userDataLoading && userData) {
        router.push('/chat');
    }
  }, [authLoading, userDataLoading, userData, router]);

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
    if (!user || !auth.currentUser) {
      toast({ variant: 'destructive', title: 'Error', description: 'No user session found. Please try logging in again.' });
      router.push('/login');
      return;
    }
    setIsSubmitting(true);

    try {
      let avatarUrl = `https://placehold.co/100x100.png?text=${data.name.charAt(0)}`;
      const avatarFile = data.avatarFile as File | undefined;

      if (avatarFile) {
        const storageRef = ref(storage, `avatars/${user.uid}/${avatarFile.name}`);
        const snapshot = await uploadBytes(storageRef, avatarFile);
        avatarUrl = await getDownloadURL(snapshot.ref);
      }

      // Update Firebase Auth user profile first
      await updateProfile(auth.currentUser, {
        displayName: data.name,
        photoURL: avatarUrl
      });
      
      const selectedLanguage = languageOptions.find(lang => lang.value === data.language);

      // Now create the user document in Firestore with all the data
      await updateUserData({
        id: user.uid,
        name: data.name,
        avatar: avatarUrl,
        language: data.language,
        languageFullName: selectedLanguage?.label || 'English',
        gender: data.gender,
        age: data.age,
        rating: 0,
        reviews: 0,
      });

      toast({
        title: "Profile Created!",
        description: "Welcome to Talk World! Redirecting...",
      });
      
      // After successfully setting the data, MainLayout's useEffect will handle the redirect
      // because `userData` will no longer be null. We don't need to push the router here.
      // This prevents the race condition.

    } catch (error: any) {
      console.error("Profile setup failed:", error);
      toast({ variant: 'destructive', title: 'Error', description: `Failed to set up profile: ${error.message}` });
      setIsSubmitting(false); // Only set submitting to false on error, on success we wait for redirect.
    }
  };
  
  if (authLoading || (!authLoading && !userDataLoading && userData) || isSubmitting) {
    // Show loader if:
    // 1. Auth is loading
    // 2. We're not loading but a user with data landed here (they will be redirected by useEffect)
    // 3. The form is currently being submitted
    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
    )
  }

  // If we reach here, it means loading is done and userData is null, so show the form.
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-lg shadow-lg rounded-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Set Up Your Profile</CardTitle>
          <CardDescription>
            Choose your display name, avatar, and a few more details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="flex justify-center">
                <div className="relative cursor-pointer" onClick={handleAvatarClick}>
                  <Avatar className="h-24 w-24 border-4 border-muted">
                    <AvatarImage src={avatarPreview || undefined} alt="Avatar" />
                    <AvatarFallback className="text-3xl">
                      {form.watch("name")?.charAt(0).toUpperCase() || <Camera className="h-10 w-10 text-muted-foreground"/>}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute bottom-0 right-0 bg-primary text-primary-foreground p-1.5 rounded-full">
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

              <FormField
                control={form.control}
                name="language"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Primary Language</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select your language" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {languageOptions.map(lang => (
                          <SelectItem key={lang.value} value={lang.value}>{lang.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      This helps us with real-time translation.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="age"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Age</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="e.g., 25" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="gender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gender for Voice</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value}
                          className="flex items-center space-x-4 pt-2"
                        >
                          <FormItem className="flex items-center space-x-2 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="male" />
                            </FormControl>
                            <FormLabel className="font-normal">Male</FormLabel>
                          </FormItem>
                          <FormItem className="flex items-center space-x-2 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="female" />
                            </FormControl>
                            <FormLabel className="font-normal">Female</FormLabel>
                          </FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Button type="submit" className="w-full text-lg h-12 mt-6" disabled={isSubmitting}>
                {isSubmitting ? (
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
