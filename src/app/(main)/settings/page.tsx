
'use client';

import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronRight, User, Bell, Lock, HelpCircle, LogOut } from 'lucide-react';
import Link from 'next/link';

export default function SettingsPage() {
    const { user, logout } = useAuth();
    const router = useRouter();

    const handleLogout = async () => {
        await logout();
        router.push('/login');
    };

    const settingsItems = [
        { icon: User, label: 'Account', description: 'Privacy, security, change number', href: '/profile' },
        { icon: Bell, label: 'Notifications', description: 'Message, group & call tones', href: '#' },
        { icon: Lock, label: 'Privacy', description: 'Block contacts, disappearing messages', href: '#' },
        { icon: HelpCircle, label: 'Help', description: 'Help center, contact us, privacy policy', href: '#' },
    ];

    if (!user) {
        return null;
    }

    return (
        <div className="p-4 sm:p-6 bg-muted/30 min-h-full">
            <Card className="max-w-3xl mx-auto">
                <CardHeader>
                    <Link href="/profile" className="flex items-center gap-4 p-2 -m-2 rounded-lg hover:bg-accent">
                        <Avatar className="h-16 w-16">
                             <AvatarImage src={user.photoURL || "https://placehold.co/100x100.png"} alt="User avatar" data-ai-hint="male avatar" />
                            <AvatarFallback>{user.displayName ? user.displayName.substring(0, 2).toUpperCase() : 'U'}</AvatarFallback>
                        </Avatar>
                        <div>
                            <CardTitle className="text-2xl">{user.displayName || 'User'}</CardTitle>
                            <CardDescription>{user.phoneNumber || 'No phone number'}</CardDescription>
                        </div>
                    </Link>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        {settingsItems.map((item, index) => (
                             <Link key={index} href={item.href} className="flex items-center gap-4 p-3 rounded-lg hover:bg-accent transition-colors">
                                <item.icon className="h-6 w-6 text-muted-foreground" />
                                <div className="flex-1">
                                    <h3 className="font-semibold">{item.label}</h3>
                                    <p className="text-sm text-muted-foreground">{item.description}</p>
                                </div>
                                <ChevronRight className="h-5 w-5 text-muted-foreground" />
                            </Link>
                        ))}
                         <div className="pt-4">
                           <Button variant="destructive" className="w-full justify-start gap-4 p-6" onClick={handleLogout}>
                                <LogOut className="h-6 w-6" />
                                <span className='text-lg'>Logout</span>
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
