
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/use-auth'
import { Loader2 } from 'lucide-react'

// This page becomes the central entry point and loading screen.
// It decides whether to show the login page or redirect to the main app.
export default function RootPage() {
  const { user, loading, userData, userDataLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    // Wait for both auth and user data to finish loading
    if (!loading && !userDataLoading) {
      if (user && userData) {
        // User is logged in and has a profile, go to the app
        router.push('/chat')
      } else if (user && !userData) {
        // User is logged in but needs to set up their profile
        router.push('/profile-setup')
      } else {
        // No user, stay on the login page (which is now login/page.tsx)
        router.push('/login');
      }
    }
  }, [user, loading, userData, userDataLoading, router])

  // Show a loading spinner while we determine the user's state
  return (
    <div className="flex h-screen items-center justify-center bg-background">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
    </div>
  )
}
