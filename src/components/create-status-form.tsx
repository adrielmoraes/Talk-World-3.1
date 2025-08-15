
'use client'

import { useState, type ChangeEvent, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Loader2, UploadCloud } from 'lucide-react'
import Image from 'next/image'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { statuses } from '@/lib/data'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

const statusFormSchema = z.object({
  caption: z.string().max(280, "Caption can't be more than 280 characters.").optional(),
  image: z.any().refine((files) => files?.length === 1, "Image is required."),
})

type StatusFormValues = z.infer<typeof statusFormSchema>

interface CreateStatusFormProps {
  onStatusPosted: () => void;
}

export default function CreateStatusForm({ onStatusPosted }: CreateStatusFormProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const { user, userId } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<StatusFormValues>({
    resolver: zodResolver(statusFormSchema),
    defaultValues: {
      caption: "",
    },
  })
  
  const { register, setValue } = form;

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        form.setError("image", { type: "manual", message: "Image must be smaller than 5MB." });
        return;
      }
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
      // Manually set the value for react-hook-form
      setValue('image', e.target.files);
    }
  }

  const onSubmit = async (data: StatusFormValues) => {
    if (!user || !userId) {
        toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to post a status.' });
        return;
    }
    
    setIsLoading(true)

    try {
      // Simulate upload and Firestore write for local testing
      // This avoids Firebase security rule issues during development
      
      const imageFile = data.image[0] as File;
      const imageUrl = URL.createObjectURL(imageFile); // Use local object URL for preview

      // Add to local data array
      statuses.unshift({
        id: `status-${Date.now()}`,
        userId: userId,
        image: imageUrl,
        caption: data.caption || '',
        timestamp: new Date(),
      });

      // Simulate a network delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({ title: 'Success!', description: 'Your status has been posted.' });
      onStatusPosted();
      router.refresh(); // Refresh the page to show the new status from local data

    } catch (error) {
      console.error("Failed to post status", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to post status. Please try again.' });
    } finally {
      setIsLoading(false)
    }
  }

  return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div 
              className={cn(
                "relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted/75 transition-colors",
                form.formState.errors.image && "border-destructive"
              )}
              onClick={() => fileInputRef.current?.click()}
            >
              {imagePreview ? (
                <Image src={imagePreview} alt="Image preview" layout="fill" className="object-contain rounded-lg" />
              ) : (
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <UploadCloud className="w-10 h-10 mb-3 text-muted-foreground" />
                  <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click to upload</span></p>
                  <p className="text-xs text-muted-foreground">PNG, JPG, or WEBP (MAX. 5MB)</p>
                </div>
              )}
              <Input 
                id="file-upload"
                type="file" 
                accept="image/jpeg,image/png,image/webp" 
                className="hidden"
                ref={fileInputRef}
                {...register("image")}
                onChange={handleImageChange}
              />
            </div>
             {form.formState.errors.image && <FormMessage>{form.formState.errors.image.message as string}</FormMessage>}

          <FormField
            control={form.control}
            name="caption"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Caption (Optional)</FormLabel>
                <FormControl>
                  <Textarea placeholder="Add a caption..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Posting...
              </>
            ) : (
              'Post Status'
            )}
          </Button>
        </form>
      </Form>
  )
}
