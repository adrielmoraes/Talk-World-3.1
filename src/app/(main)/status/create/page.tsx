
'use client';

import { useState, useRef, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Smile, Type, Pen, Send, Settings2, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { db, storage } from '@/lib/firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';

export default function CreateStatusPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { userId } = useAuth();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({
          variant: 'destructive',
          title: 'Image too large',
          description: 'Please select an image smaller than 5MB.',
        });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!imagePreview) {
      toast({
        variant: 'destructive',
        title: 'No image selected',
        description: 'Please select an image to post as your status.',
      });
      return;
    }
    if (!userId) {
      toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to post.' });
      return;
    }

    setIsLoading(true);

    try {
      // Note: For this to work, you must have security rules in Firebase Storage that allow writes.
      // Example rule for development (allows any authenticated user to write):
      // rules_version = '2';
      // service firebase.storage {
      //   match /b/{bucket}/o {
      //     match /statuses/{userId}/{statusId} {
      //       allow write: if request.auth != null && request.auth.uid == userId;
      //     }
      //   }
      // }
      const statusId = `status-${Date.now()}`;
      const storageRef = ref(storage, `statuses/${userId}/${statusId}`);
      
      // Upload the image as a data URL (which is what imagePreview is)
      const uploadResult = await uploadString(storageRef, imagePreview, 'data_url');
      const downloadURL = await getDownloadURL(uploadResult.ref);

      // Now, save the status metadata to Firestore
      // Note: Ensure your Firestore security rules allow writes to the 'statuses' collection.
      await addDoc(collection(db, 'statuses'), {
        userId,
        imageUrl: downloadURL,
        caption: caption || '',
        timestamp: serverTimestamp(),
        // Add other fields like privacy settings in the future
      });

      toast({ title: 'Success!', description: 'Your status has been posted.' });
      router.push('/world-marketing');
      router.refresh();
      
    } catch (error) {
      console.error("Failed to post status", error);
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Failed to post status. Check console and Firebase security rules.' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col h-full w-full">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-20 p-4 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent">
        <Button variant="ghost" size="icon" className="rounded-full" onClick={() => router.back()}>
          <ArrowLeft />
        </Button>
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" className="rounded-full">
            <Pen />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full">
            <Smile />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full">
            <Type />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main
        className="flex-1 flex items-center justify-center bg-black"
        onClick={() => !imagePreview && fileInputRef.current?.click()}
      >
        {imagePreview ? (
          <Image
            src={imagePreview}
            alt="Status preview"
            layout="fill"
            className="object-contain"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-center p-8 cursor-pointer">
            <UploadCloud className="w-16 h-16 mb-4 text-neutral-400" />
            <h2 className="text-xl font-semibold">Tap to add a photo</h2>
            <p className="text-neutral-500">Select a photo from your gallery</p>
          </div>
        )}
        <Input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleImageChange}
          className="hidden"
        />
      </main>

      {/* Footer */}
      {imagePreview && (
        <footer className="absolute bottom-0 left-0 right-0 z-20 p-4 bg-gradient-to-t from-black/50 to-transparent">
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-black/30 rounded-full backdrop-blur-sm">
                <Input
                    type="text"
                    placeholder="Add a caption..."
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    className="w-full bg-transparent border-none text-white placeholder:text-neutral-300 focus-visible:ring-0 focus-visible:ring-offset-0"
                />
            </div>
            <Button
              size="icon"
              className="rounded-full bg-[#25D366] hover:bg-[#1EBE57] w-12 h-12"
              onClick={handleSubmit}
              disabled={isLoading}
            >
              <Send className="text-white" />
            </Button>
          </div>
          <div className="mt-2 flex justify-start">
             <Button variant="ghost" size="sm" className="text-xs h-auto px-3 py-1 rounded-full bg-black/30 backdrop-blur-sm">
                <Settings2 className="w-3 h-3 mr-1" />
                Status privacy
             </Button>
          </div>
        </footer>
      )}
    </div>
  );
}
