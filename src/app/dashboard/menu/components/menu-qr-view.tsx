"use client"

import React, { useRef, useState, useEffect } from "react"
import { ArrowLeft, Download, Sparkles, Pencil } from "lucide-react"
import { QRCodeSVG, QRCodeCanvas } from "qrcode.react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogHeader } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

interface MenuQrViewProps {
  onBack: () => void
}

export const MenuQrView: React.FC<MenuQrViewProps> = ({ onBack }) => {
  const [permanentUrl, setPermanentUrl] = useState("")
  const [badgeText, setBadgeText] = useState("CARTA EN PDF")
  const [titleText, setTitleText] = useState("Restaurante Anticuchería Matías")
  const [subtitleText, setSubtitleText] = useState("Escanea para abrir la carta digital")

  // Modal State
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [formBadge, setFormBadge] = useState(badgeText)
  const [formTitle, setFormTitle] = useState(titleText)
  const [formSubtitle, setFormSubtitle] = useState(subtitleText)

  const canvasRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPermanentUrl(`${window.location.origin}/carta`)
      try {
        const saved = localStorage.getItem("foodcore_qr_card_texts")
        if (saved) {
          const parsed = JSON.parse(saved)
          if (parsed.badge) setBadgeText(parsed.badge)
          if (parsed.title) setTitleText(parsed.title)
          if (parsed.subtitle) setSubtitleText(parsed.subtitle)
        }
      } catch {
        // Ignorar error de lectura de localStorage
      }
    }
  }, [])

  const handleOpenEdit = () => {
    setFormBadge(badgeText)
    setFormTitle(titleText)
    setFormSubtitle(subtitleText)
    setIsEditOpen(true)
  }

  const handleSaveTexts = (e: React.FormEvent) => {
    e.preventDefault()
    setBadgeText(formBadge)
    setTitleText(formTitle)
    setSubtitleText(formSubtitle)
    try {
      localStorage.setItem(
        "foodcore_qr_card_texts",
        JSON.stringify({ badge: formBadge, title: formTitle, subtitle: formSubtitle })
      )
    } catch {
      // Ignorar error de guardado en localStorage
    }
    setIsEditOpen(false)
    toast.success("Textos de la carta actualizados")
  }

  const handleDownloadPng = () => {
    const qrCanvas = canvasRef.current?.querySelector("canvas")
    if (!qrCanvas) {
      toast.error("No se pudo generar la imagen del QR")
      return
    }

    // Canvas de alta resolución con soporte Retina (2x)
    const scale = 2
    const canvas = document.createElement("canvas")
    const cardW = 400
    const cardH = 520
    const padding = 12
    const totalW = cardW + padding * 2
    const totalH = cardH + padding * 2

    canvas.width = totalW * scale
    canvas.height = totalH * scale

    const ctx = canvas.getContext("2d")
    if (!ctx) {
      toast.error("Error al inicializar el lienzo de exportación")
      return
    }

    ctx.scale(scale, scale)

    const cardX = padding
    const cardY = padding
    const radius = 28

    // 1. Fondo de la tarjeta
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(cardX, cardY, cardW, cardH, radius)
    ctx.fillStyle = "#ffffff"
    ctx.fill()

    // 2. Borde Dorado
    ctx.lineWidth = 5
    ctx.strokeStyle = "#f59e0b" // Amber-500
    ctx.stroke()
    ctx.restore()

    let currentY = cardY + 28

    // 3. Insignia Superior (Badge) - Texto 1: 2 puntos más grande que el título (21px vs 19px)
    ctx.save()
    ctx.font = "900 21px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    const badgeUpper = badgeText.trim().toUpperCase()
    const badgeTextW = ctx.measureText(badgeUpper).width
    const badgePadX = 18
    const badgePadY = 6
    const badgeW = badgeTextW + badgePadX * 2
    const badgeH = 34
    const badgeX = cardX + (cardW - badgeW) / 2

    ctx.beginPath()
    ctx.roundRect(badgeX, currentY, badgeW, badgeH, 17)
    ctx.fillStyle = "#fef3c7" // amber-100
    ctx.fill()

    ctx.fillStyle = "#d97706" // amber-600
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(badgeUpper, badgeX + badgeW / 2, currentY + badgeH / 2 + 1)
    ctx.restore()

    currentY += badgeH + 14

    // 4. Nombre / Título del Restaurante - Texto 2: 19px
    ctx.save()
    ctx.font = "900 19px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    ctx.fillStyle = "#09090b"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(titleText.trim().toUpperCase(), cardX + cardW / 2, currentY + 8)
    ctx.restore()

    currentY += 28

    // 5. Contenedor del Código QR (En el centro)
    const qrBoxSize = 250
    const qrBoxX = cardX + (cardW - qrBoxSize) / 2
    const qrBoxY = currentY

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 18)
    ctx.fillStyle = "#ffffff"
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = "#e4e4e7"
    ctx.stroke()
    ctx.restore()

    // Dibujar el código QR limpio en el centro
    const qrInnerMargin = 14
    const qrSize = qrBoxSize - qrInnerMargin * 2
    ctx.drawImage(
      qrCanvas,
      qrBoxX + qrInnerMargin,
      qrBoxY + qrInnerMargin,
      qrSize,
      qrSize
    )

    currentY += qrBoxSize + 24

    // 6. Subtítulo / Instrucción - Texto 3 (DEBAJO del QR): Mismo tamaño que el título (19px)
    ctx.save()
    ctx.font = "700 19px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    ctx.fillStyle = "#3f3f46" // zinc-700
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(subtitleText.trim(), cardX + cardW / 2, currentY + 8)
    ctx.restore()

    // Descarga directa en formato PNG
    const url = canvas.toDataURL("image/png")
    const link = document.createElement("a")
    const safeName = titleText.replace(/[^a-zA-Z0-9]/g, "_")
    link.download = `Ficha_QR_${safeName || "Carta"}.png`
    link.href = url
    link.click()
    toast.success("Ficha con QR y borde descargada en PNG (alta calidad)")
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={onBack} className="gap-1.5 cursor-pointer border-[#E5DFD3]">
          <ArrowLeft className="w-4 h-4" /> Volver a la Carta
        </Button>
        <Badge variant="primary" className="font-bold flex items-center gap-1">
          <Sparkles className="w-3 h-3" /> QR PDF Permanente
        </Badge>
      </div>

      <Card className="text-center p-6 sm:p-8 space-y-6 shadow-sm border border-[#E5DFD3] dark:border-zinc-800">
        <CardHeader className="p-0 space-y-2">
          <CardTitle className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-zinc-100">
            Código QR de la Carta en PDF
          </CardTitle>
          <p className="text-xs sm:text-sm text-zinc-500 max-w-lg mx-auto">
            Al escanear este código QR, los clientes abrirán directamente el <strong>PDF interactivo</strong> de la carta con el diseño oficial, platos del día y precios actualizados en tiempo real.
          </p>
        </CardHeader>

        <CardContent className="p-0 flex flex-col items-center space-y-6">
          {/* Printable Card Container con borde dorado */}
          <div className="p-6 sm:p-8 bg-white rounded-3xl border-4 border-amber-500 shadow-2xl inline-flex flex-col items-center max-w-sm text-zinc-900">
            {/* Textos Superiores: 1. Badge (2 puntos más grande que el título: 20px) y 2. Nombre (18px) */}
            <div className="text-center space-y-2 mb-4">
              <span className="text-[20px] leading-tight uppercase tracking-wider font-black text-amber-600 bg-amber-50 px-4 py-1 rounded-full inline-block">
                {badgeText}
              </span>
              <h3 className="text-lg font-black tracking-tight text-zinc-950 uppercase">
                {titleText}
              </h3>
            </div>

            {/* Centro: Código QR (Limpio sin imagen central) */}
            <div className="p-4 bg-white rounded-2xl border-2 border-zinc-200 shadow-inner">
              {permanentUrl ? (
                <QRCodeSVG
                  value={permanentUrl}
                  size={200}
                  level="H"
                  includeMargin={true}
                />
              ) : (
                <div className="w-[200px] h-[200px] bg-zinc-100 animate-pulse rounded-xl" />
              )}
            </div>

            {/* Texto Inferior: 3. Debajo del QR (Mismo tamaño que el título: text-lg / 18px) */}
            <div className="mt-4 text-center">
              <p className="text-lg font-bold text-zinc-700 max-w-[280px]">
                {subtitleText}
              </p>
            </div>

            {/* Canvas oculto para renderizado de alta resolución del QR (1024x1024) */}
            <div ref={canvasRef} className="hidden">
              {permanentUrl && (
                <QRCodeCanvas
                  value={permanentUrl}
                  size={1024}
                  level="H"
                  includeMargin={true}
                />
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              variant="outline"
              className="gap-2 font-bold cursor-pointer"
              onClick={handleOpenEdit}
            >
              <Pencil className="w-4 h-4 text-amber-600" /> Editar Textos
            </Button>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white gap-2 font-bold cursor-pointer shadow-md"
              onClick={handleDownloadPng}
            >
              <Download className="w-4 h-4" /> Descargar QR en PNG
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Modal / Dialog de Edición de Textos */}
      <Dialog isOpen={isEditOpen} onClose={() => setIsEditOpen(false)}>
        <DialogHeader
          title="Editar Textos del QR"
          description="Personaliza los textos que acompañan al código QR de la carta"
          onClose={() => setIsEditOpen(false)}
        />
        <form onSubmit={handleSaveTexts} className="p-6 space-y-4">
          <div className="space-y-1.5 text-left">
            <Label htmlFor="badge-text">1. Texto Superior (Insignia)</Label>
            <Input
              id="badge-text"
              value={formBadge}
              onChange={(e) => setFormBadge(e.target.value)}
              placeholder="Ej: CARTA EN PDF"
              required
            />
          </div>

          <div className="space-y-1.5 text-left">
            <Label htmlFor="title-text">2. Nombre del Restaurante / Título</Label>
            <Input
              id="title-text"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="Ej: Restaurante Anticuchería Matías"
              required
            />
          </div>

          <div className="space-y-1.5 text-left">
            <Label htmlFor="subtitle-text">3. Texto Inferior / Instrucción</Label>
            <Input
              id="subtitle-text"
              value={formSubtitle}
              onChange={(e) => setFormSubtitle(e.target.value)}
              placeholder="Ej: Escanea para abrir la carta digital"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditOpen(false)}
              className="cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer shadow-md"
            >
              Confirmar
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
