
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { auth, db } from '@/lib/firebase'
import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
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
import { useAuth } from '@/hooks/use-auth'

const countries = [
    { code: '1', name: 'USA', flag: '🇺🇸' },
    { code: '55', name: 'Brazil', flag: '🇧🇷' },
    { code: '972', name: 'Israel', flag: '🇮🇱' },
    { code: '86', name: 'China', flag: '🇨🇳' },
    { code: '91', name: 'India', flag: '🇮🇳' },
    { code: '7', name: 'Russia', flag: '🇷🇺' },
    { code: '62', name: 'Indonesia', flag: '🇮🇩' },
    { code: '92', name: 'Pakistan', flag: '🇵🇰' },
    { code: '234', name: 'Nigeria', flag: '🇳🇬' },
    { code: '880', name: 'Bangladesh', flag: '🇧🇩' },
    { code: '81', name: 'Japan', flag: '🇯🇵' },
    { code: '52', name: 'Mexico', flag: '🇲🇽' },
    { code: '63', name: 'Philippines', flag: '🇵🇭' },
    { code: '20', name: 'Egypt', flag: '🇪🇬' },
    { code: '84', name: 'Vietnam', flag: '🇻🇳' },
    { code: '90', name: 'Turkey', flag: '🇹🇷' },
    { code: '49', name: 'Germany', flag: '🇩🇪' },
    { code: '44', name: 'UK', flag: '🇬🇧' },
    { code: '33', name: 'France', flag: '🇫🇷' },
    { code: '39', name: 'Italy', flag: '🇮🇹' },
    { code: '27', name: 'South Africa', flag: '🇿🇦' },
    { code: '82', name: 'South Korea', flag: '🇰🇷' },
    { code: '1', name: 'Canada', flag: '🇨🇦' },
    { code: '54', name: 'Argentina', flag: '🇦🇷' },
    { code: '34', name: 'Spain', flag: '🇪🇸' },
];

const phoneFormSchema = z.object({
  countryCode: z.string({ required_error: "Please select a country."}),
  phoneNumber: z.string().min(5, { message: 'Please enter a valid phone number.' }),
  terms: z.boolean().refine(val => val === true, {
    message: "You must accept the terms to continue.",
  }),
})
type PhoneFormValues = z.infer<typeof phoneFormSchema>

const otpFormSchema = z.object({
  otp: z.string().length(6, { message: 'Your code must be 6 digits.' }),
})
type OtpFormValues = z.infer<typeof otpFormSchema>


export default function LoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { user, loading } = useAuth();
  
  const [isLoading, setIsLoading] = useState(false)
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');

  // Redirect if user is already logged in
  useEffect(() => {
    if (!loading && user) {
        router.push('/chat');
    }
  }, [user, loading, router]);


  const phoneForm = useForm<PhoneFormValues>({
    resolver: zodResolver(phoneFormSchema),
    defaultValues: { phoneNumber: '', terms: false, countryCode: "1" },
  })

  const otpForm = useForm<OtpFormValues>({
    resolver: zodResolver(otpFormSchema),
    defaultValues: { otp: '' },
  })
  
  const setupRecaptcha = () => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(
        auth,
        'recaptcha-container',
        { 'size': 'invisible' }
      );
    }
  };

  const onPhoneSubmit = async (data: PhoneFormValues) => {
    setIsLoading(true);
    setupRecaptcha();
    
    const appVerifier = window.recaptchaVerifier!;
    const fullPhoneNumber = `+${data.countryCode}${data.phoneNumber.replace(/\D/g, '')}`;
    setPhoneNumber(fullPhoneNumber);

    try {
      const result = await signInWithPhoneNumber(auth, fullPhoneNumber, appVerifier);
      setConfirmationResult(result);
      setStep('otp');
      toast({
        title: 'Verification code sent!',
        description: 'Check your phone for the OTP code.',
      });
    } catch (error: any) {
      console.error("Error sending OTP: ", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to send verification code. Please try again.',
      });
       if (typeof window.grecaptcha !== 'undefined' && window.recaptchaVerifier) {
        window.grecaptcha.reset(window.recaptchaVerifier.widgetId);
      }
    } finally {
      setIsLoading(false);
    }
  }

  const onOtpSubmit = async (data: OtpFormValues) => {
    if (!confirmationResult) return;
    setIsLoading(true);

    try {
      const result = await confirmationResult.confirm(data.otp);
      const user = result.user;

      // Check if user has a profile document in Firestore
      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        // User exists, go to main app
        toast({ title: "Welcome back!" });
        router.push('/chat');
      } else {
        // New user, go to profile setup
        toast({ title: 'Success!', description: 'Phone number verified. Please set up your profile.' });
        router.push('/profile-setup');
      }

    } catch (error: any) {
      console.error("Error verifying OTP: ", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.code === 'auth/code-expired' 
          ? 'The code has expired. Please request a new one.' 
          : 'Invalid verification code. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const selectedCountryCode = phoneForm.watch('countryCode');

  if (loading || (!loading && user)) {
     return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div id="recaptcha-container"></div>
      <Card className="w-full max-w-md shadow-2xl rounded-2xl">
        <CardHeader className="text-center">
            <div className="mx-auto bg-primary rounded-full p-2 w-20 h-20 flex items-center justify-center -mt-16 border-4 border-background">
                <Logo className="text-primary-foreground h-12 w-12"/>
            </div>
          {step === 'phone' ? (
            <>
              <CardTitle className="text-3xl font-bold mt-4">Welcome to Talk World</CardTitle>
              <CardDescription>The app that breaks language barriers. Please confirm your country and enter your phone number.</CardDescription>
            </>
          ) : (
            <>
              <CardTitle className="text-3xl font-bold mt-4">Verification</CardTitle>
              <CardDescription>Enter the 6-digit code sent to {phoneNumber}.</CardDescription>
            </>
          )}
        </CardHeader>

        {step === 'phone' ? (
            <CardContent>
            <Form {...phoneForm}>
                <form onSubmit={phoneForm.handleSubmit(onPhoneSubmit)} className="space-y-4">
                <div className="flex gap-2">
                    <FormField
                        control={phoneForm.control}
                        name="countryCode"
                        render={({ field }) => (
                        <FormItem className="w-2/5">
                            <FormLabel>Country</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue asChild>
                                    <span className="flex items-center gap-2">
                                        {countries.find(c => c.code === selectedCountryCode)?.flag}
                                        (+{selectedCountryCode})
                                    </span>
                                    </SelectValue>
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {countries.map(c => (
                                    <SelectItem key={`${c.code}-${c.name}`} value={c.code}>
                                    <span className="flex items-center gap-2">{c.flag} {c.name} (+{c.code})</span>
                                    </SelectItem>
                                ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={phoneForm.control}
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
                    control={phoneForm.control}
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
        ) : (
            <CardContent>
                <Form {...otpForm}>
                    <form onSubmit={otpForm.handleSubmit(onOtpSubmit)} className="space-y-6">
                        <FormField
                            control={otpForm.control}
                            name="otp"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Verification Code</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Enter 6-digit code" {...field} maxLength={6} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" className="w-full text-lg h-12" disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Verify & Continue
                        </Button>
                    </form>
                </Form>
            </CardContent>
        )}

        <CardFooter className="flex flex-col items-center justify-center text-xs text-muted-foreground gap-2">
            {step === 'phone' ? (
                <p>We will send you an SMS to verify your phone number. Message and data rates may apply.</p>
            ) : (
                <>
                 <p>Didn't receive the code?</p>
                  <Button
                      variant="link"
                      type="button"
                      onClick={() => {
                        phoneForm.handleSubmit(onPhoneSubmit)();
                      }}
                      disabled={isLoading}
                      className="font-semibold p-0 h-auto"
                  >
                      Resend Code
                  </Button>
                   <Button
                      variant="link"
                      type="button"
                      onClick={() => setStep('phone')}
                      disabled={isLoading}
                      className="text-xs p-0 h-auto mt-2"
                  >
                      Change phone number
                  </Button>
                </>
            )}
         </CardFooter>
      </Card>
    </div>
  )
}
