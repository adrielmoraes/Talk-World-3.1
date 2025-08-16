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
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Loader2 } from 'lucide-react'
import Logo from '@/components/logo'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import Link from 'next/link'

const countries = [
    { code: '1', name: 'USA (+1)' },
    { code: '44', name: 'UK (+44)' },
    { code: '55', name: 'Brazil (+55)' },
    { code: '91', name: 'India (+91)' },
    { code: '81', name: 'Japan (+81)' },
]

const loginFormSchema = z.object({
  countryCode: z.string({ required_error: "Please select a country."}),
  phoneNumber: z.string().min(5, { message: 'Please enter a valid phone number.' }),
  terms: z.boolean().refine(val => val === true, {
    message: "You must accept the terms to continue.",
  }),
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
    defaultValues: { phoneNumber: '', terms: false, countryCode: "55" },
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
    const phoneNumberE164 = `+${data.countryCode}${data.phoneNumber.replace(/\D/g, '')}`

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
      if (window.grecaptcha) {
        // @ts-ignore
        window.recaptchaVerifier.render().then(widgetId => grecaptcha.reset(widgetId));
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md shadow-2xl rounded-2xl">
        <CardHeader className="text-center">
            <div className="mx-auto bg-primary rounded-full p-2 w-20 h-20 flex items-center justify-center -mt-16 border-4 border-background">
                <Logo className="text-primary-foreground h-12 w-12"/>
            </div>
          <CardTitle className="text-3xl font-bold mt-4">Welcome to Talk World</CardTitle>
          <CardDescription>The app that breaks language barriers. Please confirm your country and enter your phone number.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="flex gap-2">
                 <FormField
                    control={form.control}
                    name="countryCode"
                    render={({ field }) => (
                      <FormItem className="w-1/3">
                        <FormLabel>Country</FormLabel>
                         <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Code" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {countries.map(c => <SelectItem key={c.code} value={c.code}>+{c.code}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phoneNumber"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input placeholder="Your phone number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              </div>

               <FormField
                control={form.control}
                name="terms"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 shadow-sm">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>
                         I agree to the <Link href="#" className="text-primary hover:underline">Terms of Service</Link> and <Link href="#" className="text-primary hover:underline">Privacy Policy</Link>.
                      </FormLabel>
                       <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full text-lg h-12" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Agree and Continue
              </Button>
            </form>
          </Form>
        </CardContent>
         <CardFooter className="text-center text-xs text-muted-foreground">
            <p>We will send you an SMS to verify your phone number. Message and data rates may apply.</p>
         </CardFooter>
      </Card>
      <div id="recaptcha-container"></div>
    </div>
  )
}
