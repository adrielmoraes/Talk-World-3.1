
'use client'

import { type ReactNode, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  MessageSquare,
  Users,
  ImageIcon,
  Settings,
  Camera,
  Search,
  MoreVertical,
  Phone,
} from 'lucide-react'

import { AuthProvider, useAuth } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import Logo from '@/components/logo'
import { Loader2 } from 'lucide-react'

const navItems = [
  { href: '/chat', icon: MessageSquare, label: 'Chat' },
  { href: '/contacts', icon: Phone, label: 'Calls' },
  { href: '/world-marketing', icon: ImageIcon, label: 'World Marketing' },
  { href: '/settings', icon: Settings, label: 'Settings' },
];


function MainLayoutContent({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, loading: authLoading, userData, userDataLoading } = useAuth()

  useEffect(() => {
    // This is the gatekeeper for the main app.
    // It waits for auth loading to finish. If there's no user, redirect to login.
    if (!authLoading && !user) {
        router.push('/login');
    }
  }, [user, authLoading, router]);

  // Don't render layout for full-screen pages like status creation or calls
  const isFullScreenPage = pathname.startsWith('/status/create') || 
                           pathname.startsWith('/call/') || 
                           pathname.startsWith('/video-call/');
                           
  if (isFullScreenPage) {
    return <>{children}</>;
  }
  
  // While any data is loading, or if the user/userData isn't available yet, show a spinner.
  // This prevents rendering the layout for a split second before a redirect.
  if (authLoading || userDataLoading || !user || !userData) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    )
  }

  const getHeaderTitle = () => {
    if (pathname.startsWith('/chat')) return 'Talk World'
    if (pathname.startsWith('/contacts')) return 'Calls'
    if (pathname.startsWith('/world-marketing')) return 'World Marketing'
    if (pathname.startsWith('/settings/privacy')) return 'Privacy'
    if (pathname.startsWith('/settings/notifications')) return 'Notifications'
    if (pathname.startsWith('/settings/storage')) return 'Storage and Data'
    if (pathname.startsWith('/settings/help')) return 'Help'
    if (pathname.startsWith('/settings')) return 'Settings'
    if (pathname.startsWith('/profile')) return 'Profile'
    return 'Talk World'
  }

  return (
    <div className="flex flex-col h-screen bg-background text-foreground" style={{
      '--header-height': '3.5rem',
      '--nav-height': '4rem',
    } as React.CSSProperties}>
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between h-[var(--header-height)] px-4 bg-primary text-primary-foreground shadow-md">
         <div className="flex items-center gap-2">
            <Logo />
            <h1 className="text-xl font-bold">{getHeaderTitle()}</h1>
         </div>
         <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="icon">
                <Link href="/status/create?mode=camera">
                    <Camera className="w-5 h-5" />
                </Link>
            </Button>
             <Button variant="ghost" size="icon">
                <Search className="w-5 h-5" />
            </Button>
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="relative">
                        <MoreVertical className="w-5 h-5" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem asChild>
                        <Link href="/settings" className="flex items-center">
                            <Settings className="mr-2 h-4 w-4" />
                            <span>Settings</span>
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                        <Link href="/profile" className="flex items-center">
                            <Users className="mr-2 h-4 w-4" />
                            <span>Profile</span>
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                        <Link href="/status/create?mode=text" className="flex items-center">
                            <ImageIcon className="mr-2 h-4 w-4" />
                            <span>Create Status</span>
                        </Link>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
         </div>
      </header>

      <main className="flex-1 mt-[var(--header-height)] mb-[var(--nav-height)] overflow-y-auto">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-20 flex items-center justify-around h-[var(--nav-height)] bg-primary text-primary-foreground shadow-[0_-1px_3px_rgba(0,0,0,0.1)]">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex flex-col items-center justify-center gap-1 w-full h-full transition-colors',
              pathname.startsWith(item.href) ? 'text-white' : 'text-primary-foreground/70 hover:text-white'
            )}
          >
            <item.icon className="w-6 h-6" />
            <span className="text-xs font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  )
}

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <MainLayoutContent>{children}</MainLayoutContent>
    </AuthProvider>
  )
}
