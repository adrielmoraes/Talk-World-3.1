
'use client'

import React, { useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { db, storage } from '@/lib/firebase'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { ref, uploadString, getDownloadURL } from 'firebase/storage'
import { toast } from 'sonner'
import ModernStatusEditor from '@/components/modern-status-editor'
import { toBlob } from 'html-to-image'

interface Element {
  id: string
  [key: string]: any
}

export default function CreateStatusPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const mode = searchParams.get('mode') || 'text'

  const handleSave = useCallback(async (elements: Element[], background: string, music?: string) => {
    if (!user) {
      toast.error('Você precisa estar logado para criar um status')
      return
    }

    setIsLoading(true)

    try {
      // Create a canvas element to render the status
      const canvas = document.createElement('div')
      canvas.style.width = '360px'
      canvas.style.height = '640px'
      canvas.style.background = background
      canvas.style.position = 'relative'
      canvas.style.fontFamily = 'Arial, sans-serif'
      
      // Render elements on canvas
      elements.forEach(element => {
        const elementDiv = document.createElement('div')
        elementDiv.style.position = 'absolute'
        elementDiv.style.left = `${element.x}px`
        elementDiv.style.top = `${element.y}px`
        elementDiv.style.transform = `rotate(${element.rotation || 0}deg)`
        elementDiv.style.opacity = `${element.opacity || 1}`
        
        if ('text' in element) {
          elementDiv.textContent = element.text
          elementDiv.style.fontSize = `${element.fontSize}px`
          elementDiv.style.color = element.color
          elementDiv.style.fontFamily = element.fontFamily
          elementDiv.style.fontWeight = element.fontWeight
          elementDiv.style.fontStyle = element.fontStyle
          elementDiv.style.textDecoration = element.textDecoration
          elementDiv.style.textAlign = element.textAlign
          
          if (element.shadow) {
            elementDiv.style.textShadow = '2px 2px 4px rgba(0,0,0,0.5)'
          }
          
          if (element.outline) {
            elementDiv.style.webkitTextStroke = '1px #000'
          }
        } else if ('src' in element) {
          const img = document.createElement(element.type === 'video' ? 'video' : 'img')
          img.src = element.src
          img.style.width = `${element.width}px`
          img.style.height = `${element.height}px`
          img.style.objectFit = 'cover'
          img.style.borderRadius = `${element.borderRadius || 0}px`
          
          if (element.shadow) {
            img.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)'
          }
          
          elementDiv.appendChild(img)
        } else if ('type' in element && element.type !== 'image' && element.type !== 'video' && element.type !== 'audio') {
          elementDiv.style.width = `${element.width}px`
          elementDiv.style.height = `${element.height}px`
          elementDiv.style.backgroundColor = element.color
          
          if (element.borderWidth > 0) {
            elementDiv.style.border = `${element.borderWidth}px solid ${element.borderColor}`
          }
          
          if (element.type === 'circle') {
            elementDiv.style.borderRadius = '50%'
          }
          
          if (element.shadow) {
            elementDiv.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)'
          }
        }
        
        canvas.appendChild(elementDiv)
      })
      
      // Temporarily add canvas to DOM for rendering
      document.body.appendChild(canvas)
      
      // Convert to blob
      const blob = await toBlob(canvas)
      
      // Remove canvas from DOM
      document.body.removeChild(canvas)
      
      if (!blob) {
        throw new Error('Falha ao gerar imagem do status')
      }
      
      // Upload image to Firebase Storage
      const imageRef = ref(storage, `status/${user.uid}/${Date.now()}.png`)
      await uploadString(imageRef, await blobToBase64(blob), 'data_url')
      const imageUrl = await getDownloadURL(imageRef)
      
      // Upload music if provided
      let musicUrl = null
      if (music) {
        const musicRef = ref(storage, `status-music/${user.uid}/${Date.now()}.mp3`)
        const musicBlob = await fetch(music).then(r => r.blob())
        await uploadString(musicRef, await blobToBase64(musicBlob), 'data_url')
        musicUrl = await getDownloadURL(musicRef)
      }
      
      // Save status to Firestore
      await addDoc(collection(db, 'status'), {
        userId: user.uid,
        userName: user.displayName || 'Usuário',
        userAvatar: user.photoURL || '',
        type: 'image',
        content: imageUrl,
        music: musicUrl,
        elements: elements,
        background: background,
        timestamp: serverTimestamp(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      })
      
      toast.success('Status criado com sucesso!')
      router.push('/world-marketing')
      
    } catch (error) {
      console.error('Erro ao criar status:', error)
      toast.error('Erro ao criar status. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }, [user, router])

  const handleCancel = useCallback(() => {
    router.back()
  }, [router])

  // Helper function to convert blob to base64
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-background border-b">
        <div className="flex items-center justify-between p-4">
          <Button variant="ghost" size="icon" onClick={handleCancel}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">Criar Status</h1>
          <div className="w-10" /> {/* Spacer */}
        </div>
      </div>

      {/* Content */}
      <div className="pt-16">
        {isLoading ? (
          <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
              <p>Criando seu status...</p>
            </div>
          </div>
        ) : (
          <ModernStatusEditor
            onSave={handleSave}
            onCancel={handleCancel}
            initialElements={[]}
            initialBackground={mode === 'camera' ? '#000000' : '#1a1a1a'}
          />
        )}
      </div>
    </div>
  )
}
