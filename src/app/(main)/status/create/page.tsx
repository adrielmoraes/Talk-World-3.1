
'use client';

import { useState, useRef, ChangeEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { X, Type, Send, Settings2, UploadCloud, Palette, CaseSensitive } from 'lucide-react';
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
  'bg-fuchsia-700',
  'bg-gradient-to-br from-blue-500 to-purple-600',
  'bg-gradient-to-br from-green-400 to-teal-500',
  'bg-gradient-to-br from-yellow-400 to-orange-500',
  'bg-gradient-to-br from-pink-500 to-rose-500',
  'bg-gradient-to-br from-indigo-500 to-violet-600',
  'bg-gray-800',
];

const fonts = [
    { name: 'Sans Serif', className: 'font-sans' },
    { name: 'Serif', className: 'font-serif' },
    { name: 'Monospace', className: 'font-mono' },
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
  const [textBgStyle, setTextBgStyle] = useState(0); // 0: transparent, 1: solid bg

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
      let imageToUpload: string | null = imagePreview;

      // If it's a text status, convert the div to an image
      if (statusMode === 'text' && textStatusRef.current) {
        imageToUpload = await toPng(textStatusRef.current, { quality: 0.95 });
      }

      if (statusMode === 'photo' && caption && textStatusRef.current) {
        const fullStatusNode = document.getElementById('status-preview-container');
        if (fullStatusNode) {
          imageToUpload = await toPng(fullStatusNode, { quality: 0.95 });
        }
      }


      if (!imageToUpload) {
        throw new Error('Could not generate or find image for status.');
      }
      
      const statusId = `status-${Date.now()}`;
      const storageRef = ref(storage, `statuses/${userId}/${statusId}`);
      
      const uploadResult = await uploadString(storageRef, imageToUpload, 'data_url');
      const downloadURL = await getDownloadURL(uploadResult.ref);

      await addDoc(collection(db, 'statuses'), {
        userId,
        imageUrl: downloadURL,
        caption: statusMode === 'photo' ? caption : textStatus, 
        timestamp: serverTimestamp(),
        type: statusMode, 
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

  const cycleTextBg = () => {
      setTextBgStyle(prev => (prev + 1) % 2);
  }

  const handleTextToolClick = () => {
    if (statusMode === 'photo') {
        setIsTypingTextOverlay(true);
    } else {
        cycleFont();
    }
  }
  
  const captionContainerStyle = textBgStyle === 1
        ? cn('bg-black/70 px-4 py-2 rounded-lg', backgroundColors[bgColorIndex])
        : 'bg-transparent';

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col h-full w-full">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-20 p-4 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent">
        <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={() => router.back()}>
          <X />
        </Button>
        <div className="flex items-center gap-2">
           {isTypingTextOverlay && (
              <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={cycleTextBg}>
                <CaseSensitive />
              </Button>
           )}
          <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={handleTextToolClick}>
            <Type />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={() => setBgColorIndex(prev => (prev + 1) % backgroundColors.length)}>
            <Palette />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="status-preview-container"
        className="flex-1 flex items-center justify-center relative"
        onClick={() => !imagePreview && !textStatus && fileInputRef.current?.click()}
      >
        {statusMode === 'photo' && imagePreview && (
          <>
            <Image
              src={imagePreview}
              alt="Status preview"
              layout="fill"
              className="object-contain"
            />
            {(isTypingTextOverlay || caption) && (
                <div ref={textStatusRef} className={cn("absolute inset-0 flex items-center justify-center p-8", isTypingTextOverlay ? 'bg-black/50' : '')}>
                     <div className={captionContainerStyle}>
                        <Textarea
                            placeholder={isTypingTextOverlay ? "Type something..." : ""}
                            value={caption}
                            onChange={(e) => setCaption(e.target.value)}
                            className={cn(
                                "w-full text-center text-2xl font-bold bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 resize-none",
                                textColor,
                                fonts[fontIndex].className
                            )}
                            onBlur={() => setIsTypingTextOverlay(false)}
                            autoFocus={isTypingTextOverlay}
                        />
                     </div>
                </div>
            )}
          </>
        )}
         {statusMode === 'photo' && !imagePreview && (
            <div className="flex flex-col items-center justify-center text-center p-8 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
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
                    autoFocus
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
          {(imagePreview || textStatus.trim()) && (
            <div className="flex items-end justify-between">
                <Button variant="ghost" size="sm" className="text-xs h-auto px-3 py-1 rounded-full bg-black/50 backdrop-blur-sm">
                    <Settings2 className="w-3 h-3 mr-1" />
                    Status (Contacts)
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
          )}
        </footer>
    </div>
  );
}

    

    