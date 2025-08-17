
'use client';

import * as React from 'react';
import { useState, useRef, ChangeEvent, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { X, Type, Send, UploadCloud, Palette, CaseSensitive, Trash2, Edit, Camera, ZoomIn, ZoomOut, AlertTriangle, SwitchCamera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { db, storage } from '@/lib/firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL, uploadBytes } from 'firebase/storage';
import { toBlob } from 'html-to-image';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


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

const colorPalette = ['#FFFFFF', '#000000', '#FF3B30', '#FF9500', '#FFCC00', '#4CD964', '#5AC8FA', '#007AFF', '#5856D6'];

const MAX_VIDEO_DURATION = 45000; // 45 seconds

interface TextElement {
    id: number;
    text: string;
    position: { x: number; y: number };
    fontIndex: number;
    bgStyle: number; // 0: transparent, 1: solid bg
    textColor: string;
    backgroundColor: string;
    isEditing: boolean;
    scale: number;
}

function CreateStatusPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { userId } = useAuth();
  
  const initialMode = searchParams.get('mode') || 'photo'; // photo, text, camera
  const [mode, setMode] = useState(initialMode);
  
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);


  const [textElements, setTextElements] = useState<TextElement[]>([]);
  const [activeTextId, setActiveTextId] = useState<number | null>(null);
  
  const [bgColorIndex, setBgColorIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const statusPreviewRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [cameraFacingMode, setCameraFacingMode] = useState<'user' | 'environment'>('environment');

  const [draggingState, setDraggingState] = useState<{ id: number; offsetX: number; offsetY: number } | null>(null);
  const [isTrashVisible, setIsTrashVisible] = useState(false);
  const [isOverTrash, setIsOverTrash] = useState(false);
  
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const videoChunksRef = useRef<Blob[]>([]);
  const captureButtonTimerRef = useRef<NodeJS.Timeout | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const stopCurrentStream = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  const getCameraPermission = async (facingMode: 'user' | 'environment') => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Camera API not available in this browser.');
        }

        stopCurrentStream();

        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: facingMode }, 
            audio: true 
        });
        setHasCameraPermission(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings to use this feature.',
        });
      }
    };


  useEffect(() => {
    if (mode === 'camera') {
      getCameraPermission(cameraFacingMode);
    }
    
    return () => {
      stopCurrentStream();
    }
  }, [mode, cameraFacingMode, toast]);

  const handleSwitchCamera = () => {
    setCameraFacingMode(prev => (prev === 'user' ? 'environment' : 'user'));
  };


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
      setImageBlob(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        setVideoPreview(null);
        setMode('photo');
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handlePhotoCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const dataUrl = canvas.toDataURL('image/png');
        canvas.toBlob((blob) => {
            if(blob) setImageBlob(blob);
        }, 'image/png');
        setImagePreview(dataUrl);
        setVideoPreview(null);
        setMode('photo'); // Switch to editor mode
        stopCurrentStream();
      }
    }
  };

  const startRecording = () => {
      if (videoRef.current?.srcObject) {
          setIsRecordingVideo(true);
          videoChunksRef.current = [];
          const stream = videoRef.current.srcObject as MediaStream;
          mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'video/webm' });
          
          mediaRecorderRef.current.ondataavailable = (event) => {
              if (event.data.size > 0) {
                  videoChunksRef.current.push(event.data);
              }
          };

          mediaRecorderRef.current.onstop = () => {
              const videoBlob = new Blob(videoChunksRef.current, { type: 'video/webm' });
              const videoUrl = URL.createObjectURL(videoBlob);
              setVideoBlob(videoBlob);
              setVideoPreview(videoUrl);
              setImagePreview(null);
              setMode('photo'); // Switch to editor/preview mode
              stopCurrentStream();
          };

          mediaRecorderRef.current.start();

          // Progress indicator logic
          const startTime = Date.now();
          recordingIntervalRef.current = setInterval(() => {
              const elapsedTime = Date.now() - startTime;
              if (elapsedTime >= MAX_VIDEO_DURATION) {
                  stopRecording();
              } else {
                  setRecordingProgress((elapsedTime / MAX_VIDEO_DURATION) * 100);
              }
          }, 100);
      }
  };

  const stopRecording = () => {
      if (mediaRecorderRef.current && isRecordingVideo) {
          mediaRecorderRef.current.stop();
          setIsRecordingVideo(false);
          setRecordingProgress(0);
          if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
      }
  };

  const handleCaptureButtonPress = () => {
      captureButtonTimerRef.current = setTimeout(() => {
          startRecording();
      }, 200); // 200ms delay to differentiate from a click
  };

  const handleCaptureButtonRelease = () => {
      if (captureButtonTimerRef.current) {
          clearTimeout(captureButtonTimerRef.current);
      }
      if (isRecordingVideo) {
          stopRecording();
      } else {
          // This ensures that a short press (click) triggers photo capture.
          // It's called on mouse/touch up, but the timer check prevents it from firing after a long press.
          if (!isRecordingVideo) handlePhotoCapture();
      }
  };
  
  const handleSubmit = async () => {
    const hasContent = imageBlob || videoBlob || textElements.some(t => t.text.trim());
    if (!hasContent) {
      toast({ variant: 'destructive', title: 'Empty Status', description: 'Please add content to your status.' });
      return;
    }
    if (!userId) {
      toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to post.' });
      return;
    }

    setIsLoading(true);
    setActiveTextId(null);
    setTextElements(prev => prev.map(t => ({ ...t, isEditing: false })));

    try {
      await new Promise(resolve => setTimeout(resolve, 100));

      let downloadURL: string;
      let statusType: 'photo' | 'video' | 'text' = 'text';

      const statusId = `status-${Date.now()}`;
      let storageRef;

      if (videoBlob) {
          statusType = 'video';
          storageRef = ref(storage, `statuses/${userId}/${statusId}.webm`);
          const uploadResult = await uploadBytes(storageRef, videoBlob);
          downloadURL = await getDownloadURL(uploadResult.ref);
      } else {
          let finalImageBlob: Blob | null = imageBlob;
          statusType = imageBlob ? 'photo' : 'text';

          if (!finalImageBlob && statusPreviewRef.current) {
              finalImageBlob = await toBlob(statusPreviewRef.current, { quality: 0.95 });
          }

          if (finalImageBlob) {
            storageRef = ref(storage, `statuses/${userId}/${statusId}.png`);
            const uploadResult = await uploadBytes(storageRef, finalImageBlob);
            downloadURL = await getDownloadURL(uploadResult.ref);
          } else {
             throw new Error('Could not generate or find image for status.');
          }
      }

      await addDoc(collection(db, 'statuses'), {
        userId,
        mediaUrl: downloadURL,
        caption: textElements.map(t => t.text).join(' '), 
        timestamp: serverTimestamp(),
        type: statusType,
      });

      toast({ title: 'Success!', description: 'Your status has been posted.' });
      router.push('/world-marketing');
      
    } catch (error: any) {
      console.error("Failed to post status", error);
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: `Failed to post status. ${error.message}`
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addOrEditText = (id: number | null) => {
    setTextElements(prev => prev.map(t => ({ ...t, isEditing: false })));
    
    if (id === null) { // Add new text
        const newId = Date.now();
        const newText: TextElement = {
            id: newId,
            text: '',
            position: { x: 50, y: 50 },
            fontIndex: 0,
            bgStyle: 0, // 0: transparent, 1: solid bg
            textColor: '#FFFFFF',
            backgroundColor: '#000000',
            isEditing: true,
            scale: 1,
        };
        setTextElements(prev => [...prev, newText]);
        setActiveTextId(newId);
    } else { // Edit existing text
        setActiveTextId(id);
        setTextElements(prev => prev.map(t => t.id === id ? { ...t, isEditing: true } : t));
    }
  };

  const updateTextElement = (id: number, updates: Partial<Omit<TextElement, 'id'>>) => {
      setTextElements(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };
  
  const handleTextChange = (id: number, text: string) => {
    updateTextElement(id, { text });
  };

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent, id: number) => {
      const editingElement = textElements.find(el => el.id === id);
      if (editingElement?.isEditing) return;

      e.preventDefault();
      const target = e.currentTarget as HTMLElement;
      const rect = target.getBoundingClientRect();
      const touch = 'touches' in e ? e.touches[0] : e;
      
      const offsetX = touch.clientX - rect.left;
      const offsetY = touch.clientY - rect.top;

      setDraggingState({ id, offsetX, offsetY });
      setIsTrashVisible(true);
      
      setActiveTextId(null);
      setTextElements(prev => prev.map(t => ({...t, isEditing: false})));
  };

  const handleDragMove = (e: React.MouseEvent | React.TouchEvent) => {
      if (!draggingState) return;
      e.preventDefault();

      const touch = 'touches' in e ? e.touches[0] : e;
      const parentRect = statusPreviewRef.current?.getBoundingClientRect();
      if (!parentRect) return;

      let newX = ((touch.clientX - parentRect.left - draggingState.offsetX) / parentRect.width) * 100;
      let newY = ((touch.clientY - parentRect.top - draggingState.offsetY) / parentRect.height) * 100;

      // Clamp position to stay within the parent boundaries
      newX = Math.max(0, Math.min(100, newX));
      newY = Math.max(0, Math.min(100, newY));

      updateTextElement(draggingState.id, { position: { x: newX, y: newY } });

      const trashIcon = document.getElementById('trash-icon');
      if(trashIcon) {
          const trashRect = trashIcon.getBoundingClientRect();
          const isOver = touch.clientX >= trashRect.left && touch.clientX <= trashRect.right &&
                         touch.clientY >= trashRect.top && touch.clientY <= trashRect.bottom;
          setIsOverTrash(isOver);
      }
  };
  
  const handleDragEnd = () => {
    if (isOverTrash && draggingState) {
        setTextElements(prev => prev.filter(t => t.id !== draggingState.id));
    }
    setDraggingState(null);
    setIsTrashVisible(false);
    setIsOverTrash(false);
  };

  useEffect(() => {
    const moveHandler = (e: any) => handleDragMove(e);
    const endHandler = () => handleDragEnd();

    if (draggingState) {
        window.addEventListener('mousemove', moveHandler);
        window.addEventListener('mouseup', endHandler);
        window.addEventListener('touchmove', moveHandler);
        window.addEventListener('touchend', endHandler);
    }
    return () => {
        window.removeEventListener('mousemove', moveHandler);
        window.removeEventListener('mouseup', endHandler);
        window.removeEventListener('touchmove', moveHandler);
        window.removeEventListener('touchend', endHandler);
    }
  }, [draggingState, isOverTrash]);

  const cycleFont = (fontIndex?: number) => {
    if (activeTextId) {
      const currentElement = textElements.find(t => t.id === activeTextId);
      if (currentElement) {
        const nextFontIndex = fontIndex ?? (currentElement.fontIndex + 1) % fonts.length;
        updateTextElement(activeTextId, { fontIndex: nextFontIndex });
      }
    }
  };
  
  const changeTextScale = (amount: number) => {
    if (activeTextId) {
        const currentElement = textElements.find(t => t.id === activeTextId);
        if (currentElement) {
            updateTextElement(activeTextId, { scale: Math.max(0.5, currentElement.scale + amount) });
        }
    }
  };

  const cycleTextBg = () => {
      if (activeTextId) {
          const currentElement = textElements.find(t => t.id === activeTextId);
          if (currentElement) {
              const nextBgStyle = (currentElement.bgStyle + 1) % 2;
              updateTextElement(activeTextId, { bgStyle: nextBgStyle });
          }
      }
  }

  const setTextColor = (color: string) => {
    if (activeTextId) {
        updateTextElement(activeTextId, { textColor: color });
    }
  }
  
  const hasContent = imageBlob || videoBlob || textElements.some(t => t.text.trim());
  const activeElement = textElements.find(t => t.id === activeTextId);
  const isTextEditing = activeElement?.isEditing ?? false;

  const renderContent = () => {
    if (mode === 'camera') {
        return (
            <div className="w-full h-full bg-black flex items-center justify-center">
                 <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                 <canvas ref={canvasRef} className="hidden" />
                 {hasCameraPermission === false && (
                    <Alert variant="destructive" className="m-4">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Camera Access Required</AlertTitle>
                        <AlertDescription>
                            Please allow camera access in your browser to use this feature. You may need to refresh the page.
                        </AlertDescription>
                    </Alert>
                 )}
            </div>
        )
    }

    if (videoPreview) {
      return (
        <video src={videoPreview} autoPlay loop muted playsInline className="object-contain w-full h-full" />
      )
    }
    
    if (imagePreview) { // Photo mode with an image
      return (
        <Image
          src={imagePreview}
          alt="Status preview"
          fill
          className="object-contain"
        />
      );
    }

    if (mode === 'photo' && !imagePreview) { // Photo mode, no image yet
        return (
             <div className="flex flex-col items-center justify-center text-center p-8 cursor-pointer h-full" onClick={() => fileInputRef.current?.click()}>
                <UploadCloud className="w-16 h-16 mb-4 text-neutral-400" />
                <h2 className="text-xl font-semibold">Tap to add a photo</h2>
                <p className="text-neutral-500">Select a photo from your gallery</p>
            </div>
        )
    }

    // Text mode (no image)
    return null;
  };
  
  const handleDoneEditing = () => {
    setActiveTextId(null);
    setTextElements(prev => prev.map(t => ({...t, isEditing: false})));
  }

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col h-full w-full">
      {/* Header */}
      <header className={cn(
        "absolute top-0 left-0 right-0 z-20 p-4 flex items-center bg-gradient-to-b from-black/50 to-transparent",
        isTextEditing ? "justify-end" : "justify-between"
      )}>
        {!isTextEditing && (
            <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={() => router.back()}>
              <X />
            </Button>
        )}
        <div className="flex items-center gap-2">
         {isTextEditing ? (
             <Button className='rounded-full' onClick={handleDoneEditing}>Done</Button>
         ) : (
            <>
                <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={() => addOrEditText(null)}>
                    <Type />
                </Button>
            </>
         )}
        </div>
      </header>
      
      {/* Editing tools - only visible when editing text */}
      {isTextEditing && (
        <>
            {/* Color Slider */}
            <div className="absolute top-1/2 -translate-y-1/2 right-2 z-30 flex flex-col items-center gap-1 bg-black/20 rounded-full p-1">
                {colorPalette.map(color => (
                    <button
                        key={color}
                        style={{ backgroundColor: color }}
                        className={cn("w-6 h-6 rounded-full border-2", activeElement?.textColor === color ? 'border-white' : 'border-white/50')}
                        onClick={() => setTextColor(color)}
                    />
                ))}
            </div>
            {/* Font/Style toggles */}
            <div className='absolute top-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-black/30 rounded-full p-2'>
                 <Button variant="ghost" size="icon" className="rounded-full" onClick={() => !imagePreview && setBgColorIndex(prev => (prev + 1) % backgroundColors.length)}>
                    <Palette />
                </Button>
                <Button variant="ghost" size="icon" className="rounded-full" onClick={() => cycleFont()}>
                    <span className={cn("font-bold text-lg", fonts[activeElement?.fontIndex ?? 0].className)}>Aa</span>
                </Button>
                 <Button variant="ghost" size="icon" className="rounded-full" onClick={cycleTextBg}>
                    <CaseSensitive />
                </Button>
            </div>
        </>
      )}

      {/* Main Content */}
      <main className={cn(
          "flex-1 flex items-center justify-center relative transition-colors duration-300",
          isTextEditing && "bg-black/70"
        )}
        onMouseMove={handleDragMove}
        onTouchMove={handleDragMove}
        onMouseUp={handleDragEnd}
        onTouchEnd={handleDragEnd}
      >
        <div 
          ref={statusPreviewRef}
          className={cn(
            "relative w-full h-full flex items-center justify-center overflow-hidden",
            !imagePreview && !videoPreview && mode === 'text' && backgroundColors[bgColorIndex]
          )}
          onClick={(e) => {
              if (e.target === e.currentTarget && !isTextEditing) {
                addOrEditText(null);
              } else if (e.target === e.currentTarget && isTextEditing) {
                 handleDoneEditing();
              }
          }}
        >
          {renderContent()}
          
          {/* Render Text Elements */}
          {textElements.map((el) => (
             <div
                key={el.id}
                style={{
                  position: 'absolute',
                  left: `${el.position.x}%`,
                  top: `${el.position.y}%`,
                  transform: `translate(-50%, -50%) scale(${el.scale})`,
                  cursor: draggingState ? 'grabbing' : (isTextEditing ? 'default' : 'grab'),
                  pointerEvents: isTextEditing && el.id !== activeTextId ? 'none' : 'auto',
                  width: 'auto',
                  zIndex: el.id === activeTextId ? 50 : 40,
                }}
                onMouseDown={(e) => !isTextEditing && handleDragStart(e, el.id)}
                onTouchStart={(e) => !isTextEditing && handleDragStart(e, el.id)}
                onDoubleClick={(e) => { e.stopPropagation(); addOrEditText(el.id); }}
             >
                <div 
                    className={cn(
                        'px-3 py-1.5',
                        el.bgStyle === 1 && 'rounded-lg'
                    )}
                    style={{ 
                        backgroundColor: el.bgStyle === 1 ? el.backgroundColor + 'BF' : 'transparent', // BF for ~75% opacity
                    }}
                >
                    {el.isEditing ? (
                       <Textarea
                          value={el.text}
                          onChange={(e) => handleTextChange(el.id, e.target.value)}
                          className={cn(
                            "w-full text-center text-3xl font-bold bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 resize-none min-w-[1ch]",
                             fonts[el.fontIndex].className
                          )}
                          style={{ color: el.textColor }}
                          autoFocus
                          rows={1}
                       />
                    ) : (
                      <p 
                        className={cn(
                          "w-full text-center text-3xl font-bold whitespace-pre-wrap min-h-[44px]",
                          fonts[el.fontIndex].className,
                          !el.text.trim() && 'hidden'
                        )}
                        style={{ color: el.textColor }}
                      >
                        {el.text}
                      </p>
                    )}
                </div>
             </div>
          ))}
        </div>
        
        <Input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleImageChange}
          className="hidden"
        />
      </main>
      
      {isTrashVisible && (
        <div id="trash-icon" className={cn(
            "absolute bottom-4 left-1/2 -translate-x-1/2 z-50 p-4 rounded-full transition-all",
            isOverTrash ? 'bg-red-500 scale-125' : 'bg-black/50'
        )}>
            <Trash2 className="w-8 h-8 text-white" />
        </div>
      )}

      {/* Footer */}
     {!isTextEditing && (
        <footer className="absolute bottom-0 left-0 right-0 z-20 p-4 bg-gradient-to-t from-black/50 to-transparent">
            {mode === 'camera' && hasCameraPermission ? (
                <div className="flex justify-center items-center relative">
                    <div className="relative w-20 h-20">
                      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100">
                        <circle
                          className="text-white/30"
                          stroke="currentColor"
                          strokeWidth="4"
                          cx="50"
                          cy="50"
                          r="48"
                          fill="transparent"
                        />
                        <circle
                          className="text-red-500"
                          stroke="currentColor"
                          strokeWidth="4"
                          cx="50"
                          cy="50"
                          r="48"
                          fill="transparent"
                          strokeDasharray="301.59"
                          strokeDashoffset={301.59 - (recordingProgress / 100) * 301.59}
                          style={{ transition: 'stroke-dashoffset 0.1s linear' }}
                          transform="rotate(-90 50 50)"
                        />
                      </svg>
                       <button
                          className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-white/30 hover:bg-white/50 border-4 border-white transition-transform duration-200"
                          style={{ transform: isRecordingVideo ? 'scale(0.8)' : 'scale(1)'}}
                          onMouseDown={handleCaptureButtonPress}
                          onMouseUp={handleCaptureButtonRelease}
                          onTouchStart={handleCaptureButtonPress}
                          onTouchEnd={handleCaptureButtonRelease}
                      />
                    </div>
                     <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleSwitchCamera}
                        className="absolute right-4 bottom-1/2 translate-y-1/2 rounded-full bg-black/40 hover:bg-black/60"
                      >
                        <SwitchCamera className="w-6 h-6" />
                      </Button>
                </div>
            ) : (
            <div className="flex items-end justify-between">
                <div>
                    {mode === 'text' && (
                    <Button variant="ghost" className="bg-black/30" onClick={() => fileInputRef.current?.click()}>
                        Status (Contacts)
                    </Button>
                    )}
                </div>
                <Button
                    size="icon"
                    className="rounded-full bg-[#25D366] hover:bg-[#1EBE57] w-12 h-12"
                    onClick={handleSubmit}
                    disabled={isLoading || !hasContent}
                >
                    {isLoading ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div> : <Send className="text-white" />}
                </Button>
            </div>
            )}
        </footer>
     )}
    </div>
  );
}

export default function CreateStatusPage() {
    return (
        // Suspense boundary is required for useSearchParams
        <React.Suspense fallback={<div>Loading...</div>}>
            <CreateStatusPageContent />
        </React.Suspense>
    )
}
