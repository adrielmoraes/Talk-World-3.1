'use client'

import { useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Loader2 } from 'lucide-react'
import Image from 'next/image'
import { useAuth } from '@/hooks/use-auth'
import { storage, db } from '@/lib/firebase'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { useToast } from '@/hooks/use-toast'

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
  const { user } = useAuth();
  const { toast } = useToast();

  const form = useForm<StatusFormValues>({
    resolver: zodResolver(statusFormSchema),
    defaultValues: {
      caption: "",
    },
  })
  
  const { register } = form;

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
    }
  }

  const onSubmit = async (data: StatusFormValues) => {
    if (!user) {
        toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to post a status.' });
        return;
    }
    
    setIsLoading(true)

    try {
      const imageFile = data.image[0] as File;
      
      // 1. Upload image to Firebase Storage
      const storageRef = ref(storage, `status/${user.uid}/${Date.now()}-${imageFile.name}`);
      const uploadResult = await uploadBytes(storageRef, imageFile);
      const imageUrl = await getDownloadURL(uploadResult.ref);

      // 2. Save status metadata to Firestore
      await addDoc(collection(db, 'statuses'), {
        userId: user.uid,
        image: imageUrl,
        caption: data.caption || '',
        timestamp: serverTimestamp(),
        type: 'image', // For future use (video, text, etc.)
      });

      toast({ title: 'Success!', description: 'Your status has been posted.' });
      onStatusPosted();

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
          <FormItem>
            <FormLabel>Image</FormLabel>
            <FormControl>
                <Input type="file" accept="image/jpeg,image/png,image/webp" 
                  {...register("image")}
                  onChange={handleImageChange}
                />
            </FormControl>
            <FormMessage>{form.formState.errors.image?.message as string}</FormMessage>
          </FormItem>
          
          {imagePreview && (
            <div className="mt-4 flex justify-center">
              <Image src={imagePreview} alt="Image preview" width={200} height={300} className="rounded-lg object-contain max-h-[300px]" />
            </div>
          )}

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
