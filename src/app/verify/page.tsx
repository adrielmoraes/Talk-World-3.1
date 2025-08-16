
'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Loader2, ArrowLeft } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import Link from 'next/link'
import { RecaptchaVerifier, signInWithPhoneNumber, Auth } from 'firebase/auth'
import { auth } from '@/lib/firebase'

const verifyFormSchema = z.object({
  otp: z.string().length(6, { message: 'Your code must be 6 digits.' }),
})

type VerifyFormValues = z.infer<typeof verifyFormSchema>

export default function VerifyPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const { setUser } = useAuth();
  const [otp, setOtp] = useState<string[]>(new Array(6).fill(""));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [resendCooldown, setResendCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    } else {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const form = useForm<VerifyFormValues>({
    resolver: zodResolver(verifyFormSchema),
    defaultValues: { otp: '' },
  })

  useEffect(() => {
    const otpValue = otp.join('');
    if (otpValue.length === 6) {
        form.setValue('otp', otpValue);
        // Automatically trigger form submission
        onSubmit({ otp: otpValue });
    }
  }, [otp, form]);


  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const { value } = e.target;
    // Allow only single digits
    if (!/^\d?$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Move to next input if a digit is entered
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };
  
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').slice(0, 6).split('');
    if (pasteData.length === 6 && pasteData.every(char => /^\d$/.test(char))) {
        setOtp(pasteData);
        inputRefs.current[5]?.focus();
    }
  };

  const resendCode = async () => {
    if (!canResend) return;

    setCanResend(false);
    setIsLoading(true);

    const phoneNumber = localStorage.getItem('phoneNumberForVerification');
    if (!phoneNumber) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not find phone number. Please go back and try again.",
        });
        setIsLoading(false);
        return;
    }

    toast({
        title: "Sending new code...",
        description: "A new verification code is on its way."
    });

    try {
        const appVerifier = new RecaptchaVerifier(auth, 'recaptcha-container-resend', {
             size: 'invisible'
        });
        const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
        window.confirmationResult = confirmationResult;
        setResendCooldown(60);
    } catch (error: any) {
        console.error("Error resending OTP", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to send a new code. Please try again later."
        });
        setCanResend(true); // Allow user to try again
    } finally {
        setIsLoading(false);
    }
  }

  const onSubmit = async (data: VerifyFormValues) => {
    if (isLoading) return;
    setIsLoading(true)
    if (window.confirmationResult) {
      try {
        const result = await window.confirmationResult.confirm(data.otp)
        const user = result.user;
        setUser(user); // Set user in auth context
        toast({
          title: 'Success!',
          description: 'Phone number verified. Please set up your profile.',
        })
        router.push('/profile-setup') // Redirect to profile setup
      } catch (error: any) {
        console.error("Error verifying OTP: ", error)
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Invalid verification code. Please try again.',
        })
        setOtp(new Array(6).fill("")); // Clear OTP fields on error
        inputRefs.current[0]?.focus();
      } finally {
        setIsLoading(false)
      }
    } else {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'No verification process found. Please return to the login page.',
        });
        setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div id="recaptcha-container-resend"></div>
      <Card className="w-full max-w-md shadow-lg rounded-2xl relative">
        <Button asChild variant="ghost" size="icon" className="absolute top-4 left-4">
            <Link href="/login">
                <ArrowLeft />
            </Link>
        </Button>
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Verification</CardTitle>
          <CardDescription>Enter the 6-digit code sent to your phone.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <FormField
                control={form.control}
                name="otp"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className="flex justify-center gap-2" onPaste={handlePaste}>
                        {otp.map((digit, index) => (
                           <Input
                            key={index}
                            ref={(el) => (inputRefs.current[index] = el)}
                            type="tel"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleInputChange(e, index)}
                            onKeyDown={(e) => handleKeyDown(e, index)}
                            className="w-12 h-14 text-center text-2xl font-semibold"
                           />
                        ))}
                      </div>
                    </FormControl>
                    <div className="h-4">
                        <FormMessage className="text-center" />
                    </div>
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full text-lg h-12" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Verify Code
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex flex-col items-center justify-center text-sm">
            <p className="text-muted-foreground">Didn't receive the code?</p>
            <Button
                variant="link"
                onClick={resendCode}
                disabled={!canResend || isLoading}
                className="font-semibold"
            >
                {canResend ? "Resend Code" : `Resend in ${resendCooldown}s`}
            </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
