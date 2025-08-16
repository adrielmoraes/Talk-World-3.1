
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronRight, Bell, Lock, HelpCircle, LogOut, Languages, KeyRound, Database, Smile } from 'lucide-react';
import Link from 'next/link';
import { users as mockUsers } from '@/lib/data'; // for language full name mapping
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

export default function SettingsPage() {
    const { user, userData, logout, updateUserData, loading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    
    const [language, setLanguage] = useState(userData?.language || 'en');
    const [gender, setGender] = useState(userData?.gender || 'unspecified');

    useEffect(() => {
        if (userData) {
            setLanguage(userData.language);
            setGender(userData.gender);
        }
    }, [userData]);

    const handleLogout = async () => {
        await logout();
        router.push('/login');
    };
    
    const handleLanguageChange = async (value: string) => {
        const selectedUser = mockUsers.find(u => u.language === value);
        if (selectedUser) {
            setLanguage(value);
            await updateUserData({ language: value, languageFullName: selectedUser.languageFullName });
            toast({
                title: 'Language Updated',
                description: `Your primary language is now ${selectedUser?.languageFullName}.`,
            });
        }
    }

    const handleGenderChange = async (value: 'male' | 'female' | 'unspecified') => {
        setGender(value);
        await updateUserData({ gender: value });
        toast({
            title: 'Gender Updated',
            description: `Your voice will now be synthesized based on your selection.`,
        });
    }

    const settingsItems = [
        { icon: KeyRound, label: 'Account', description: 'Security, profile information', href: '/profile' },
        { icon: Lock, label: 'Privacy', description: 'Block contacts, manage data', href: '/settings/privacy' },
        { icon: Bell, label: 'Notifications', description: 'Message, group & call tones', href: '/settings/notifications' },
        { icon: Database, label: 'Storage and Data', description: 'Network usage, auto-download', href: '/settings/storage' },
        { icon: HelpCircle, label: 'Help', description: 'Help center, contact us, privacy policy', href: '/settings/help' },
    ];

    if (loading || !user || !userData) {
        return (
             <div className="flex items-center justify-center h-full">
                <p>Loading settings...</p>
            </div>
        );
    }

    return (
        <div className="bg-muted/30 min-h-full">
            <div className="max-w-3xl mx-auto bg-background">
                <Card className="shadow-none rounded-none">
                    <CardHeader>
                        <Link href="/profile" className="flex items-center gap-4 p-2 -m-2 rounded-lg hover:bg-accent">
                            <Avatar className="h-16 w-16">
                                 <AvatarImage src={user.photoURL || userData.avatar} alt="User avatar" />
                                <AvatarFallback>{userData.name ? userData.name.substring(0, 2).toUpperCase() : 'U'}</AvatarFallback>
                            </Avatar>
                            <div>
                                <CardTitle className="text-2xl">{userData.name || 'User'}</CardTitle>
                                <CardDescription>{user.email || 'user@example.com'}</CardDescription>
                            </div>
                        </Link>
                    </CardHeader>
                    <CardContent className="pt-2">
                        <div className="flex flex-col">
                            {settingsItems.map((item, index) => (
                                 <Link key={index} href={item.href} className="flex items-center gap-5 p-4 rounded-lg hover:bg-accent transition-colors w-full">
                                    <item.icon className="h-6 w-6 text-muted-foreground" />
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-base">{item.label}</h3>
                                        <p className="text-sm text-muted-foreground">{item.description}</p>
                                    </div>
                                    <ChevronRight className="h-5 w-5 text-muted-foreground/50" />
                                </Link>
                            ))}
                            
                             <div className="flex items-center gap-5 p-4 rounded-lg transition-colors w-full">
                                <Languages className="h-6 w-6 text-muted-foreground" />
                                <div className="flex-1">
                                    <h3 className="font-semibold text-base">App Language</h3>
                                    <p className="text-sm text-muted-foreground">Choose your primary language</p>
                                </div>
                                <Select value={language} onValueChange={handleLanguageChange}>
                                    <SelectTrigger className="w-[150px] border-0 bg-muted/50">
                                        <SelectValue placeholder="Select language" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="en">English</SelectItem>
                                        <SelectItem value="es">Español</SelectItem>
                                        <SelectItem value="fr">Français</SelectItem>
                                        <SelectItem value="de">Deutsch</SelectItem>
                                        <SelectItem value="pt">Português</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            
                            <div className="flex items-start gap-5 p-4 rounded-lg transition-colors w-full">
                                <Smile className="h-6 w-6 text-muted-foreground mt-1" />
                                <div className="flex-1">
                                    <h3 className="font-semibold text-base">Synthesized Voice Gender</h3>
                                    <p className="text-sm text-muted-foreground">Choose the voice for translations.</p>
                                </div>
                                <RadioGroup value={gender} onValueChange={handleGenderChange} className="flex flex-col space-y-2">
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="male" id="male" />
                                        <Label htmlFor="male">Male</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="female" id="female" />
                                        <Label htmlFor="female">Female</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="unspecified" id="unspecified" />
                                        <Label htmlFor="unspecified">Unspecified</Label>
                                    </div>
                                </RadioGroup>
                            </div>
                            
                             <Separator className="my-2" />
                            
                             <Button variant="ghost" className="w-full justify-start gap-5 p-4 text-base h-auto" onClick={handleLogout}>
                                <LogOut className="h-6 w-6 text-destructive" />
                                <span className='text-destructive'>Logout</span>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
