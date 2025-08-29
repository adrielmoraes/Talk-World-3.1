'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Type,
  Image,
  Video,
  Camera,
  Palette,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Move,
  Trash2,
  Download,
  Upload,
  Sparkles,
  Filter,
  Layers,
  Eye,
  EyeOff,
  Copy,
  Scissors,
  Square,
  Circle,
  Triangle,
  Star,
  Heart,
  Smile,
  Music,
  Volume2,
  VolumeX,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Shuffle
} from 'lucide-react'

interface TextElement {
  id: string
  type: 'text'
  text: string
  x: number
  y: number
  fontSize: number
  fontFamily: string
  fontWeight: string
  fontStyle: string
  textDecoration: string
  textAlign: string
  color: string
  rotation: number
  opacity: number
  shadow: boolean
  outline: boolean
}

interface MediaElement {
  id: string
  type: 'image' | 'video' | 'audio'
  src: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  opacity: number
  borderRadius: number
  shadow: boolean
}

interface ShapeElement {
  id: string
  type: 'circle' | 'rectangle' | 'triangle' | 'star' | 'heart'
  x: number
  y: number
  width: number
  height: number
  color: string
  borderWidth: number
  borderColor: string
  rotation: number
  opacity: number
  shadow: boolean
}

type Element = TextElement | MediaElement | ShapeElement

interface ModernStatusEditorProps {
  onSave: (elements: Element[], background: string, music?: string) => void
  onCancel: () => void
  initialElements?: Element[]
  initialBackground?: string
}

const fontFamilies = [
  'Arial', 'Helvetica', 'Times New Roman', 'Georgia', 'Verdana',
  'Courier New', 'Impact', 'Comic Sans MS', 'Trebuchet MS', 'Palatino'
]

const animations = [
  'none', 'fadeIn', 'slideIn', 'bounce', 'pulse', 'shake', 'rotate',
  'zoom', 'flip', 'glow', 'typewriter', 'rainbow'
]

const filters = [
  'none', 'blur', 'brightness', 'contrast', 'grayscale', 'sepia',
  'saturate', 'hue-rotate', 'invert', 'vintage', 'warm', 'cool'
]

const gradients = [
  'linear-gradient(45deg, #ff6b6b, #4ecdc4)',
  'linear-gradient(45deg, #667eea, #764ba2)',
  'linear-gradient(45deg, #f093fb, #f5576c)',
  'linear-gradient(45deg, #4facfe, #00f2fe)',
  'linear-gradient(45deg, #43e97b, #38f9d7)',
  'linear-gradient(45deg, #fa709a, #fee140)',
  'linear-gradient(45deg, #a8edea, #fed6e3)',
  'linear-gradient(45deg, #ff9a9e, #fecfef)'
]

export default function ModernStatusEditor({
  onSave,
  onCancel,
  initialElements = [],
  initialBackground = '#000000'
}: ModernStatusEditorProps) {
  const [elements, setElements] = useState<Element[]>(initialElements)
  const [selectedElement, setSelectedElement] = useState<string | null>(null)
  const [background, setBackground] = useState(initialBackground)
  const [activeTab, setActiveTab] = useState('text')
  const [isPlaying, setIsPlaying] = useState(false)
  const [backgroundMusic, setBackgroundMusic] = useState<string | null>(null)
  const [showGrid, setShowGrid] = useState(true)
  const [zoom, setZoom] = useState(100)
  const canvasRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const audioInputRef = useRef<HTMLInputElement>(null)

  const addTextElement = useCallback(() => {
    const newElement: TextElement = {
      id: `text-${Date.now()}`,
      type: 'text',
      text: 'Novo Texto',
      x: 50,
      y: 50,
      fontSize: 24,
      color: '#ffffff',
      fontFamily: 'Arial',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textDecoration: 'none',
      textAlign: 'left',
      rotation: 0,
      opacity: 1,
      shadow: false,
      outline: false
    }
    setElements(prev => [...prev, newElement])
    setSelectedElement(newElement.id)
  }, [])

  const addShapeElement = useCallback((type: ShapeElement['type']) => {
    const newElement: ShapeElement = {
      id: `shape-${Date.now()}`,
      type,
      x: 100,
      y: 100,
      width: 100,
      height: 100,
      color: '#ff6b6b',
      borderColor: '#ffffff',
      borderWidth: 0,
      rotation: 0,
      opacity: 1,
      shadow: false
    }
    setElements(prev => [...prev, newElement])
    setSelectedElement(newElement.id)
  }, [])

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const src = e.target?.result as string
      const type = file.type.startsWith('video/') ? 'video' : 'image'
      
      const newElement: MediaElement = {
        id: `media-${Date.now()}`,
        type,
        src,
        x: 50,
        y: 50,
        width: 200,
        height: 200,
        rotation: 0,
        opacity: 1,
        borderRadius: 0,
        shadow: false
      }
      setElements(prev => [...prev, newElement])
      setSelectedElement(newElement.id)
    }
    reader.readAsDataURL(file)
  }, [])

  const handleAudioUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const src = e.target?.result as string
      setBackgroundMusic(src)
    }
    reader.readAsDataURL(file)
  }, [])

  const updateElement = useCallback((id: string, updates: Partial<Element>) => {
    setElements(prev => prev.map(el => el.id === id ? { ...el, ...updates } : el))
  }, [])

  const deleteElement = useCallback((id: string) => {
    setElements(prev => prev.filter(el => el.id !== id))
    setSelectedElement(null)
  }, [])

  const duplicateElement = useCallback((id: string) => {
    const element = elements.find(el => el.id === id)
    if (!element) return

    const newElement: Element = {
      ...element,
      id: `${element.id}-copy-${Date.now()}`,
      x: element.x + 20,
      y: element.y + 20
    }
    setElements(prev => [...prev, newElement])
    setSelectedElement(newElement.id)
  }, [elements])

  const selectedElementData = elements.find(el => el.id === selectedElement)

  const renderElement = (element: Element) => {
    const commonStyles = {
      position: 'absolute' as const,
      left: element.x,
      top: element.y,
      transform: `rotate(${element.rotation}deg)`,
      opacity: element.opacity,
      cursor: 'move',
      border: selectedElement === element.id ? '2px solid #3b82f6' : 'none',
      animation: 'none'
    }

    if ('text' in element) {
      return (
        <div
          key={element.id}
          style={{
            ...commonStyles,
            fontSize: element.fontSize,
            color: element.color,
            fontFamily: element.fontFamily,
            fontWeight: element.fontWeight,
            fontStyle: element.fontStyle,
            textDecoration: element.textDecoration,
            textAlign: element.textAlign as any,
            textShadow: element.shadow ? '2px 2px 4px rgba(0,0,0,0.5)' : 'none',
            WebkitTextStroke: element.outline ? '1px #000' : 'none',
            background: 'transparent'
          }}
          onClick={() => setSelectedElement(element.id)}
        >
          {element.text}
        </div>
      )
    }

    if ('src' in element) {
      return (
        <div
          key={element.id}
          style={{
            ...commonStyles,
            width: element.width,
            height: element.height,
            borderRadius: element.borderRadius,
            boxShadow: element.shadow ? '0 4px 8px rgba(0,0,0,0.3)' : 'none',
            filter: 'none'
          }}
          onClick={() => setSelectedElement(element.id)}
        >
          {element.type === 'video' ? (
            <video
              src={element.src}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              controls
            />
          ) : (
            <img
              src={element.src}
              alt="Status media"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          )}
        </div>
      )
    }

    if ('type' in element && (element.type === 'circle' || element.type === 'rectangle' || element.type === 'triangle' || element.type === 'star' || element.type === 'heart')) {
      const shapeStyles = {
        ...commonStyles,
        width: element.width,
        height: element.height,
        backgroundColor: element.color,
        border: element.borderWidth > 0 ? `${element.borderWidth}px solid ${element.borderColor}` : 'none',
        boxShadow: element.shadow ? '0 4px 8px rgba(0,0,0,0.3)' : 'none',
        background: element.color
      }

      const shapeMap = {
        rectangle: <div style={shapeStyles} onClick={() => setSelectedElement(element.id)} />,
        circle: <div style={{ ...shapeStyles, borderRadius: '50%' }} onClick={() => setSelectedElement(element.id)} />,
        triangle: (
          <div
            style={{
              ...commonStyles,
              width: 0,
              height: 0,
              borderLeft: `${element.width / 2}px solid transparent`,
              borderRight: `${element.width / 2}px solid transparent`,
              borderBottom: `${element.height}px solid ${element.color}`,
              backgroundColor: 'transparent'
            }}
            onClick={() => setSelectedElement(element.id)}
          />
        ),
        star: (
          <Star
            size={Math.min(element.width, element.height)}
            fill={element.color}
            color={element.borderColor}
            strokeWidth={element.borderWidth}
            style={commonStyles}
            onClick={() => setSelectedElement(element.id)}
          />
        ),
        heart: (
          <Heart
            size={Math.min(element.width, element.height)}
            fill={element.color}
            color={element.borderColor}
            strokeWidth={element.borderWidth}
            style={commonStyles}
            onClick={() => setSelectedElement(element.id)}
          />
        )
      }

      return shapeMap[element.type]
    }

    return null
  }

  return (
    <div className="flex h-screen bg-gray-900 text-white">
      {/* Sidebar */}
      <div className="w-80 bg-gray-800 border-r border-gray-700 overflow-y-auto">
        <div className="p-4">
          <h2 className="text-xl font-bold mb-4">Editor de Status Moderno</h2>
          
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="text">Texto</TabsTrigger>
              <TabsTrigger value="media">Mídia</TabsTrigger>
              <TabsTrigger value="shapes">Formas</TabsTrigger>
              <TabsTrigger value="effects">Efeitos</TabsTrigger>
            </TabsList>

            <TabsContent value="text" className="space-y-4">
              <Button onClick={addTextElement} className="w-full">
                <Type className="mr-2 h-4 w-4" />
                Adicionar Texto
              </Button>
              
              {selectedElementData && 'text' in selectedElementData && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Editar Texto</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Textarea
                      value={selectedElementData.text}
                      onChange={(e) => updateElement(selectedElement!, { text: e.target.value })}
                      placeholder="Digite seu texto..."
                    />
                    
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs">Tamanho</label>
                        <Slider
                          value={[selectedElementData.fontSize]}
                          onValueChange={([value]) => updateElement(selectedElement!, { fontSize: value })}
                          min={8}
                          max={72}
                          step={1}
                        />
                      </div>
                      <div>
                        <label className="text-xs">Cor</label>
                        <Input
                          type="color"
                          value={selectedElementData.color}
                          onChange={(e) => updateElement(selectedElement!, { color: e.target.value })}
                        />
                      </div>
                    </div>

                    <Select
                      value={selectedElementData.fontFamily}
                      onValueChange={(value) => updateElement(selectedElement!, { fontFamily: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {fontFamilies.map(font => (
                          <SelectItem key={font} value={font}>{font}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div className="flex gap-2">
                      <Button
                        variant={selectedElementData.fontWeight === 'bold' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => updateElement(selectedElement!, {
                          fontWeight: selectedElementData.fontWeight === 'bold' ? 'normal' : 'bold'
                        })}
                      >
                        <Bold className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={selectedElementData.fontStyle === 'italic' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => updateElement(selectedElement!, {
                          fontStyle: selectedElementData.fontStyle === 'italic' ? 'normal' : 'italic'
                        })}
                      >
                        <Italic className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={selectedElementData.textDecoration === 'underline' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => updateElement(selectedElement!, {
                          textDecoration: selectedElementData.textDecoration === 'underline' ? 'none' : 'underline'
                        })}
                      >
                        <Underline className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant={selectedElementData.textAlign === 'left' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => updateElement(selectedElement!, { textAlign: 'left' })}
                      >
                        <AlignLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={selectedElementData.textAlign === 'center' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => updateElement(selectedElement!, { textAlign: 'center' })}
                      >
                        <AlignCenter className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={selectedElementData.textAlign === 'right' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => updateElement(selectedElement!, { textAlign: 'right' })}
                      >
                        <AlignRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="media" className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => fileInputRef.current?.click()}>
                  <Image className="mr-2 h-4 w-4" />
                  Imagem
                </Button>
                <Button onClick={() => fileInputRef.current?.click()}>
                  <Video className="mr-2 h-4 w-4" />
                  Vídeo
                </Button>
              </div>
              
              <Button onClick={() => audioInputRef.current?.click()} className="w-full">
                <Music className="mr-2 h-4 w-4" />
                Música de Fundo
              </Button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                onChange={handleAudioUpload}
                className="hidden"
              />

              {backgroundMusic && (
                <Card>
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Música de Fundo</span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setIsPlaying(!isPlaying)}
                        >
                          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setBackgroundMusic(null)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="shapes" className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <Button onClick={() => addShapeElement('rectangle')} variant="outline">
                  <Square className="h-4 w-4" />
                </Button>
                <Button onClick={() => addShapeElement('circle')} variant="outline">
                  <Circle className="h-4 w-4" />
                </Button>
                <Button onClick={() => addShapeElement('triangle')} variant="outline">
                  <Triangle className="h-4 w-4" />
                </Button>
                <Button onClick={() => addShapeElement('star')} variant="outline">
                  <Star className="h-4 w-4" />
                </Button>
                <Button onClick={() => addShapeElement('heart')} variant="outline">
                  <Heart className="h-4 w-4" />
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="effects" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Fundo</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Input
                    type="color"
                    value={background}
                    onChange={(e) => setBackground(e.target.value)}
                  />
                  
                  <div className="grid grid-cols-2 gap-2">
                    {gradients.map((gradient, index) => (
                      <div
                        key={index}
                        className="h-8 rounded cursor-pointer border-2 border-transparent hover:border-white"
                        style={{ background: gradient }}
                        onClick={() => setBackground(gradient)}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>

              {selectedElementData && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Animações</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Select
                      value={'none'}
                      onValueChange={(value) => {
                        // Animation functionality disabled for type safety
                        console.log('Animation selected:', value)
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {animations.map(animation => (
                          <SelectItem key={animation} value={animation}>
                            {animation === 'none' ? 'Nenhuma' : animation}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 flex flex-col">
        {/* Toolbar */}
        <div className="bg-gray-800 border-b border-gray-700 p-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowGrid(!showGrid)}
            >
              {showGrid ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </Button>
            
            <Separator orientation="vertical" className="h-6" />
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoom(Math.max(25, zoom - 25))}
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            
            <span className="text-sm">{zoom}%</span>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoom(Math.min(200, zoom + 25))}
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>

          {selectedElement && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => duplicateElement(selectedElement)}
              >
                <Copy className="h-4 w-4" />
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => deleteElement(selectedElement)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onCancel}>
              Cancelar
            </Button>
            <Button onClick={() => onSave(elements, background, backgroundMusic || undefined)}>
              <Sparkles className="mr-2 h-4 w-4" />
              Salvar Status
            </Button>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 p-4 overflow-auto">
          <div
            ref={canvasRef}
            className="relative mx-auto bg-black rounded-lg overflow-hidden"
            style={{
              width: `${(360 * zoom) / 100}px`,
              height: `${(640 * zoom) / 100}px`,
              background: background,
              backgroundImage: showGrid ? 'radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)' : 'none',
              backgroundSize: showGrid ? '20px 20px' : 'auto',
              transform: `scale(${zoom / 100})`
            }}
            onClick={() => setSelectedElement(null)}
          >
            {elements.map(renderElement)}
          </div>
        </div>
      </div>
    </div>
  )
}

// CSS para animações
const styles = `
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideIn {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}

@keyframes bounce {
  0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-30px); }
  60% { transform: translateY(-15px); }
}

@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.1); }
  100% { transform: scale(1); }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  10%, 30%, 50%, 70%, 90% { transform: translateX(-10px); }
  20%, 40%, 60%, 80% { transform: translateX(10px); }
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes zoom {
  0% { transform: scale(1); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

@keyframes flip {
  0% { transform: rotateY(0); }
  50% { transform: rotateY(180deg); }
  100% { transform: rotateY(360deg); }
}

@keyframes glow {
  0% { box-shadow: 0 0 5px currentColor; }
  50% { box-shadow: 0 0 20px currentColor; }
  100% { box-shadow: 0 0 5px currentColor; }
}

@keyframes typewriter {
  from { width: 0; }
  to { width: 100%; }
}

@keyframes rainbow {
  0% { color: #ff0000; }
  16% { color: #ff8000; }
  33% { color: #ffff00; }
  50% { color: #00ff00; }
  66% { color: #0080ff; }
  83% { color: #8000ff; }
  100% { color: #ff0000; }
}
`

// Inject styles
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style')
  styleSheet.textContent = styles
  document.head.appendChild(styleSheet)
}