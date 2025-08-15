'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'

const verifyFormSchema = z.object({
  otp: z.string().length(6, { message: 'Your code must be 6 digits.' }),
})

type VerifyFormValues = z.infer<typeof verifyFormSchema>

export default function VerifyPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const { setUser } = useAuth();

  const form = useForm<VerifyFormValues>({
    resolver: zodResolver(verifyFormSchema),
    defaultValues: { otp: '' },
  })

  const onSubmit = async (data: VerifyFormValues) => {
    setIsLoading(true)
    if (window.confirmationResult) {
      try {
        const result = await window.confirmationResult.confirm(data.otp)
        const user = result.user;
        setUser(user); // Set user in auth context
        toast({
          title: 'Success!',
          description: 'You have been successfully logged in.',
        })
        router.push('/chat')
      } catch (error: any) {
        console.error("Error verifying OTP: ", error)
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Invalid verification code. Please try again.',
        })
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
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">Verify Your Phone</CardTitle>
          <CardDescription>Enter the 6-digit code sent to your phone.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="otp"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Verification Code</FormLabel>
                    <FormControl>
                      <Input placeholder="123456" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Verify
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
