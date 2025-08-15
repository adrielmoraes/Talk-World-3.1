'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { auth } from '@/lib/firebase'
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Loader2 } from 'lucide-react'

const loginFormSchema = z.object({
  phoneNumber: z.string().min(10, { message: 'Please enter a valid phone number.' }),
})

type LoginFormValues = z.infer<typeof loginFormSchema>

declare global {
    interface Window {
        recaptchaVerifier?: RecaptchaVerifier;
        confirmationResult?: any;
    }
}

export default function LoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { phoneNumber: '' },
  })
  
  useEffect(() => {
    if (!window.recaptchaVerifier) {
      // The container must be visible.
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
        'callback': (response: any) => {
          // reCAPTCHA solved, allow signInWithPhoneNumber.
          console.log("reCAPTCHA solved");
        }
      });
    }
  }, []);


  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true)
    
    if (!window.recaptchaVerifier) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'reCAPTCHA not initialized. Please refresh the page.',
        });
        setIsLoading(false);
        return;
    }

    const appVerifier = window.recaptchaVerifier!;
    
    // Format phone number to E.164 format
    const phoneNumberE164 = `+${data.phoneNumber.replace(/\D/g, '')}`

    try {
      const confirmationResult = await signInWithPhoneNumber(auth, phoneNumberE164, appVerifier)
      window.confirmationResult = confirmationResult
      router.push('/verify')
      toast({
        title: 'Verification code sent!',
        description: 'Check your phone for the OTP code.',
      })
    } catch (error: any) {
      console.error("Error sending OTP: ", error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to send verification code. Please try again.',
      })
      // Reset reCAPTCHA if it fails
      // @ts-ignore
      window.recaptchaVerifier.render().then(widgetId => grecaptcha.reset(widgetId));
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">Login</CardTitle>
          <CardDescription>Enter your phone number to receive a verification code.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="phoneNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input placeholder="+1 123 456 7890" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send Code
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      <div id="recaptcha-container"></div>
    </div>
  )
}
