
'use client';

import { useState, useRef, ChangeEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Smile, Type, Pen, Send, Settings2, UploadCloud, Palette, CaseSensitive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { db, storage } from '@/lib/firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { toPng } from 'html-to-image';
import { Textarea } from '@/components/ui/textarea';


// Predefined background colors for text statuses
const backgroundColors = [
  'bg-gradient-to-br from-blue-500 to-purple-600',
  'bg-gradient-to-br from-green-400 to-teal-500',
  'bg-gradient-to-br from-yellow-400 to-orange-500',
  'bg-gradient-to-br from-pink-500 to-rose-500',
  'bg-gradient-to-br from-indigo-500 to-violet-600',
  'bg-gray-800',
];

const fonts = [
    { name: 'Roboto', className: 'font-roboto' },
    { name: 'Special Elite', className: 'font-special-elite' },
    { name: 'Lobster', className: 'font-lobster' },
]

export default function CreateStatusPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { userId } = useAuth();
  
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [textStatus, setTextStatus] = useState('');
  const [textColor, setTextColor] = useState('text-white');
  const [bgColorIndex, setBgColorIndex] = useState(0);
  const [fontIndex, setFontIndex] = useState(0);
  
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textStatusRef = useRef<HTMLDivElement>(null);
  
  const [isTypingTextOverlay, setIsTypingTextOverlay] = useState(false);

  const statusMode = imagePreview ? 'photo' : 'text';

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
    if (statusMode === 'photo' && !imagePreview) {
      toast({
        variant: 'destructive',
        title: 'No image selected',
        description: 'Please select an image to post as your status.',
      });
      return;
    }
     if (statusMode === 'text' && !textStatus.trim()) {
      toast({
        variant: 'destructive',
        title: 'Empty Status',
        description: 'Please write something for your status.',
      });
      return;
    }
    if (!userId) {
      toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to post.' });
      return;
    }

    setIsLoading(true);

    try {
      let imageToUpload = imagePreview;

      // If it's a text status, convert the div to an image
      if (statusMode === 'text' && textStatusRef.current) {
        imageToUpload = await toPng(textStatusRef.current, { quality: 0.95 });
      }

      if (!imageToUpload) {
        throw new Error('Could not generate or find image for status.');
      }
      
      const statusId = `status-${Date.now()}`;
      const storageRef = ref(storage, `statuses/${userId}/${statusId}`);
      
      // For demonstration purposes, we will add a placeholder rule comment.
      // In a real scenario, you must configure security rules in your Firebase console.
      // Example rule for Firebase Storage:
      // rules_version = '2';
      // service firebase.storage {
      //   match /b/{bucket}/o {
      //     match /statuses/{userId}/{statusId} {
      //       allow write: if request.auth != null && request.auth.uid == userId;
      //       allow read; // Or more restrictive read access
      //     }
      //   }
      // }
      
      const uploadResult = await uploadString(storageRef, imageToUpload, 'data_url');
      const downloadURL = await getDownloadURL(uploadResult.ref);

      await addDoc(collection(db, 'statuses'), {
        userId,
        imageUrl: downloadURL,
        caption: statusMode === 'photo' ? caption : textStatus, // For text mode, caption is the text itself
        timestamp: serverTimestamp(),
        type: statusMode, // store the type of status
      });

      toast({ title: 'Success!', description: 'Your status has been posted.' });
      router.push('/world-marketing');
      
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
  
  const cycleFont = () => {
    setFontIndex(prev => (prev + 1) % fonts.length);
  };

  const handleTextToolClick = () => {
    if (statusMode === 'photo') {
        setIsTypingTextOverlay(true);
    }
  }

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col h-full w-full">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-20 p-4 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent">
        <Button variant="ghost" size="icon" className="rounded-full" onClick={() => router.back()}>
          <ArrowLeft />
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="rounded-full">
            <Smile />
          </Button>
           {statusMode === 'text' && (
              <Button variant="ghost" size="icon" className="rounded-full" onClick={cycleFont}>
                <CaseSensitive />
              </Button>
            )}
          <Button variant="ghost" size="icon" className="rounded-full" onClick={handleTextToolClick}>
            <Type />
          </Button>
           {statusMode === 'text' && (
              <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setBgColorIndex(prev => (prev + 1) % backgroundColors.length)}>
                <Palette />
              </Button>
            )}
        </div>
      </header>

      {/* Main Content */}
      <main
        className="flex-1 flex items-center justify-center bg-black"
        onClick={() => statusMode === 'text' ? {} : !imagePreview && fileInputRef.current?.click()}
      >
        {statusMode === 'photo' && imagePreview && (
          <>
            <Image
              src={imagePreview}
              alt="Status preview"
              layout="fill"
              className="object-contain"
            />
            {isTypingTextOverlay && (
                <div className="absolute inset-0 flex items-center justify-center p-8 bg-black/50">
                     <Textarea
                        placeholder="Type something..."
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        className="w-full text-center text-2xl font-bold bg-transparent border-none text-white focus-visible:ring-0 focus-visible:ring-offset-0 resize-none"
                        onBlur={() => setIsTypingTextOverlay(false)}
                        autoFocus
                    />
                </div>
            )}
          </>
        )}
         {statusMode === 'photo' && !imagePreview && (
            <div className="flex flex-col items-center justify-center text-center p-8 cursor-pointer">
                <UploadCloud className="w-16 h-16 mb-4 text-neutral-400" />
                <h2 className="text-xl font-semibold">Tap to add a photo</h2>
                <p className="text-neutral-500">Select a photo from your gallery</p>
            </div>
         )}
         
        {statusMode === 'text' && (
             <div ref={textStatusRef} className={cn("absolute inset-0 flex items-center justify-center p-8", backgroundColors[bgColorIndex])}>
                <Textarea
                    placeholder="Type a status"
                    value={textStatus}
                    onChange={(e) => setTextStatus(e.target.value)}
                    className={cn(
                        "w-full text-center text-5xl font-bold bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 resize-none",
                         textColor,
                         fonts[fontIndex].className,
                    )}
                />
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
      
        <footer className="absolute bottom-0 left-0 right-0 z-20 p-4 bg-gradient-to-t from-black/50 to-transparent">
          
           {statusMode === 'text' && (
             <div className="flex justify-center items-center gap-2 mb-4">
                {backgroundColors.map((bg, index) => (
                    <button 
                        key={bg} 
                        onClick={() => setBgColorIndex(index)}
                        className={cn("w-6 h-6 rounded-full", bg, {
                            'ring-2 ring-white ring-offset-2 ring-offset-black': bgColorIndex === index
                        })}
                        aria-label={`Set background ${index + 1}`}
                    />
                ))}
             </div>
           )}

          {(imagePreview || textStatus) && (
            <>
            { statusMode === 'photo' && !isTypingTextOverlay &&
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
                </div>
            }

            <div className={cn("flex items-end justify-between", statusMode === 'photo' ? 'mt-2' : '')}>
                <Button variant="ghost" size="sm" className="text-xs h-auto px-3 py-1 rounded-full bg-black/30 backdrop-blur-sm">
                    <Settings2 className="w-3 h-3 mr-1" />
                    Status privacy
                </Button>
                <Button
                size="icon"
                className="rounded-full bg-[#25D366] hover:bg-[#1EBE57] w-12 h-12"
                onClick={handleSubmit}
                disabled={isLoading}
                >
                {isLoading ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div> : <Send className="text-white" />}
                </Button>
            </div>
            </>
          )}
        </footer>
    </div>
  );
}

    