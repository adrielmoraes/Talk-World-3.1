
'use client';

import { useState, useRef, ChangeEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { X, Type, Send, Settings2, UploadCloud, Palette, CaseSensitive, Trash2, Edit } from 'lucide-react';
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

const colorPalette = ['#FFFFFF', '#000000', '#FF3B30', '#FF9500', '#FFCC00', '#4CD964', '#5AC8FA', '#007AFF', '#5856D6'];


interface TextElement {
    id: number;
    text: string;
    position: { x: number; y: number };
    fontIndex: number;
    bgStyle: number; // 0: transparent, 1: solid bg
    textColor: string;
    backgroundColor: string;
    isEditing: boolean;
}

export default function CreateStatusPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { userId } = useAuth();
  
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [textElements, setTextElements] = useState<TextElement[]>([]);
  const [activeTextId, setActiveTextId] = useState<number | null>(null);
  
  const [bgColorIndex, setBgColorIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const statusPreviewRef = useRef<HTMLDivElement>(null);

  const [draggingState, setDraggingState] = useState<{ id: number; offsetX: number; offsetY: number } | null>(null);
  const [isTrashVisible, setIsTrashVisible] = useState(false);
  const [isOverTrash, setIsOverTrash] = useState(false);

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
    const hasContent = statusMode === 'photo' || textElements.some(t => t.text.trim());
    if (!hasContent) {
      toast({ variant: 'destructive', title: 'Empty Status', description: 'Please add an image or write something.' });
      return;
    }
    if (!userId) {
      toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to post.' });
      return;
    }

    setIsLoading(true);

    // Briefly disable editing on all text elements to capture the final state
    setActiveTextId(null);
    setTextElements(prev => prev.map(t => ({ ...t, isEditing: false })));

    try {
      // Allow time for the DOM to update before capturing
      await new Promise(resolve => setTimeout(resolve, 100));

      let imageToUpload: string | null = null;
      
      if (statusPreviewRef.current) {
        imageToUpload = await toPng(statusPreviewRef.current, { quality: 0.95 });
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
        caption: textElements.map(t => t.text).join(' '), 
        timestamp: serverTimestamp(),
        type: statusMode, 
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
            bgStyle: 0,
            textColor: '#FFFFFF',
            backgroundColor: '#000000',
            isEditing: true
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
      // Don't start dragging if we are editing text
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
      
      // Deselect any active text
      setActiveTextId(null);
      setTextElements(prev => prev.map(t => ({...t, isEditing: false})));
  };

  const handleDragMove = (e: React.MouseEvent | React.TouchEvent) => {
      if (!draggingState) return;
      e.preventDefault();

      const touch = 'touches' in e ? e.touches[0] : e;
      const parentRect = statusPreviewRef.current?.getBoundingClientRect();
      if (!parentRect) return;

      const newX = ((touch.clientX - parentRect.left - draggingState.offsetX) / parentRect.width) * 100;
      const newY = ((touch.clientY - parentRect.top - draggingState.offsetY) / parentRect.height) * 100;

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
    if (draggingState) {
        window.addEventListener('mousemove', handleDragMove);
        window.addEventListener('mouseup', handleDragEnd);
        window.addEventListener('touchmove', handleDragMove);
        window.addEventListener('touchend', handleDragEnd);
    }
    return () => {
        window.removeEventListener('mousemove', handleDragMove);
        window.removeEventListener('mouseup', handleDragEnd);
        window.removeEventListener('touchmove', handleDragMove);
        window.removeEventListener('touchend', handleDragEnd);
    }
  }, [draggingState, isOverTrash]);

  const cycleFont = () => {
    if (activeTextId) {
      const currentElement = textElements.find(t => t.id === activeTextId);
      if (currentElement) {
        const nextFontIndex = (currentElement.fontIndex + 1) % fonts.length;
        updateTextElement(activeTextId, { fontIndex: nextFontIndex });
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
  
  const setBgColor = (color: string) => {
    if (activeTextId) {
        updateTextElement(activeTextId, { backgroundColor: color });
    }
  }

  const hasContent = statusMode === 'photo' || textElements.some(t => t.text.trim());

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col h-full w-full"
      onMouseMove={handleDragMove}
      onTouchMove={handleDragMove}
      onMouseUp={handleDragEnd}
      onTouchEnd={handleDragEnd}
    >
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-20 p-4 flex flex-col gap-2 bg-gradient-to-b from-black/50 to-transparent">
        <div className="flex justify-between items-center">
            <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={() => router.back()}>
            <X />
            </Button>
            <div className="flex items-center gap-2">
            {activeTextId && (
                <>
                    <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={cycleFont}>
                        <Type />
                    </Button>
                    <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={cycleTextBg}>
                        <CaseSensitive />
                    </Button>
                </>
            )}
             {statusMode === 'text' && (
                <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={() => setBgColorIndex(prev => (prev + 1) % backgroundColors.length)}>
                    <Palette />
                </Button>
            )}
            <Button variant="ghost" size="icon" className="rounded-full bg-black/30" onClick={() => addOrEditText(null)}>
                <Edit />
            </Button>
            </div>
        </div>
        {activeTextId && (
            <div className="flex justify-center items-center gap-2 bg-black/30 rounded-full p-1">
                {colorPalette.map(color => (
                    <button
                        key={color}
                        style={{ backgroundColor: color }}
                        className="w-6 h-6 rounded-full border-2 border-white/50"
                        onClick={() => setTextColor(color)}
                    />
                ))}
            </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center relative">
        <div 
          id="status-preview-container"
          ref={statusPreviewRef}
          className={cn(
            "relative w-full h-full flex items-center justify-center",
            statusMode === 'text' && backgroundColors[bgColorIndex]
          )}
          onClick={(e) => {
              if (e.target === e.currentTarget && !imagePreview) {
                  fileInputRef.current?.click();
              }
              if (e.target === e.currentTarget) {
                setActiveTextId(null);
                setTextElements(prev => prev.map(t => ({...t, isEditing: false})));
              }
          }}
        >
          {statusMode === 'photo' && imagePreview && (
            <Image
              src={imagePreview}
              alt="Status preview"
              layout="fill"
              className="object-contain"
            />
          )}
          {statusMode === 'photo' && !imagePreview && (
            <div className="flex flex-col items-center justify-center text-center p-8 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                <UploadCloud className="w-16 h-16 mb-4 text-neutral-400" />
                <h2 className="text-xl font-semibold">Tap to add a photo</h2>
                <p className="text-neutral-500">Select a photo from your gallery</p>
            </div>
          )}
          
          {/* Render Text Elements */}
          {textElements.map((el) => (
             <div
                key={el.id}
                style={{
                  position: 'absolute',
                  left: `${el.position.x}%`,
                  top: `${el.position.y}%`,
                  transform: 'translate(-50%, -50%)',
                  cursor: draggingState ? 'grabbing' : 'grab',
                  width: 'auto',
                }}
                onMouseDown={(e) => handleDragStart(e, el.id)}
                onTouchStart={(e) => handleDragStart(e, el.id)}
                onClick={(e) => { e.stopPropagation(); addOrEditText(el.id); }}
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
                            "w-full text-center text-3xl font-bold bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 resize-none",
                             fonts[el.fontIndex].className
                          )}
                          style={{ color: el.textColor }}
                          autoFocus
                          onBlur={() => updateTextElement(el.id, { isEditing: false })}
                       />
                    ) : (
                      <p 
                        className={cn(
                          "w-full text-center text-3xl font-bold whitespace-pre-wrap",
                          fonts[el.fontIndex].className
                        )}
                        style={{ color: el.textColor }}
                      >
                        {el.text || ' '}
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
      
      {/* Trash Icon */}
      {isTrashVisible && (
        <div id="trash-icon" className={cn(
            "absolute bottom-24 left-1/2 -translate-x-1/2 z-30 p-4 rounded-full transition-all",
            isOverTrash ? 'bg-red-500 scale-125' : 'bg-black/50'
        )}>
            <Trash2 className="w-8 h-8 text-white" />
        </div>
      )}

      {/* Footer */}
      <footer className="absolute bottom-0 left-0 right-0 z-20 p-4 bg-gradient-to-t from-black/50 to-transparent">
        {hasContent && (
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

    