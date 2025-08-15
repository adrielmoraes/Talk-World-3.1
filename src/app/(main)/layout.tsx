'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  MessageSquare,
  Users,
  Store,
  LifeBuoy,
  Settings,
  PlusCircle,
  User,
} from 'lucide-react'
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuAction,
  SidebarInset,
  SidebarTrigger,
  SidebarMenuBadge,
} from '@/components/ui/sidebar'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

export default function MainLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarInset>
          <div className="flex h-full">
            <Sidebar>
              <SidebarHeader className="p-4 bg-primary text-primary-foreground">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center size-10 rounded-full bg-primary-foreground text-primary">
                    <MessageSquare className="size-6" />
                  </div>
                  <div className="flex flex-col">
                    <h2 className="text-lg font-semibold tracking-tight">
                      TalkFast
                    </h2>
                  </div>
                </div>
              </SidebarHeader>
              <SidebarContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname.startsWith('/chat')}
                      tooltip="Chats"
                    >
                      <Link href="/chat">
                        <MessageSquare />
                        <span>Chats</span>
                      </Link>
                    </SidebarMenuButton>
                    <SidebarMenuBadge>12</SidebarMenuBadge>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname.startsWith('/contacts')}
                      tooltip="Contacts"
                    >
                      <Link href="/contacts">
                        <Users />
                        <span>Contacts</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname.startsWith('/marketplace')}
                      tooltip="Marketplace"
                    >
                      <Link href="/marketplace">
                        <Store />
                        <span>Marketplace</span>
                      </Link>
                    </SidebarMenuButton>
                    <SidebarMenuAction asChild>
                      <Link href="/marketplace/create">
                        <PlusCircle />
                      </Link>
                    </SidebarMenuAction>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarContent>
              <SidebarFooter>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild tooltip="Help">
                      <Link href="#">
                        <LifeBuoy />
                        <span>Help</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild tooltip="Settings">
                      <Link href="#">
                        <Settings />
                        <span>Settings</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <div className="p-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" className="w-full justify-start gap-2">
                              <Avatar className="h-7 w-7">
                                <AvatarImage src="https://placehold.co/40x40.png" alt="@shadcn" data-ai-hint="male avatar" />
                                <AvatarFallback>JD</AvatarFallback>
                              </Avatar>
                              <span className="truncate">John Doe</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56" align="end" forceMount>
                          <DropdownMenuLabel className="font-normal">
                            <div className="flex flex-col space-y-1">
                              <p className="text-sm font-medium leading-none">John Doe</p>
                              <p className="text-xs leading-none text-muted-foreground">
                                john.doe@example.com
                              </p>
                            </div>
                          </DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                             <Link href="/profile">
                                <User className="mr-2 h-4 w-4" />
                                <span>Profile</span>
                              </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Settings className="mr-2 h-4 w-4" />
                            <span>Settings</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                           <DropdownMenuItem>
                            <LifeBuoy className="mr-2 h-4 w-4" />
                            <span>Help</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarFooter>
            </Sidebar>

            <main className="flex-1 overflow-y-auto">
              <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-primary text-primary-foreground px-4 md:px-6">
                <SidebarTrigger className="md:hidden"/>
                <h1 className="text-lg font-semibold md:text-xl capitalize">
                  {pathname.split('/').pop() || 'Chat'}
                </h1>
              </header>
              {children}
            </main>
          </div>
        </SidebarInset>
      </Sidebar>
    </SidebarProvider>
  )
}
