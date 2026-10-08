"use client"

import React, { useState, useEffect } from "react"
import {
  Printer,
  X,
  Wifi,
  Settings2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  Smartphone,
  Server,
  HelpCircle,
  Radio,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { useAuth } from "@/app/auth/useAuth"
import {
  getPrinterConfigApi,
  updatePrinterConfigApi,
  testPrinterConnectionApi,
  getSavedPrintBridgeUrl,
  savePrintBridgeUrl,
  printDirectViaBridge,
  fetchBridgeStatus,
  updateBridgeConfig,
} from "../tables/api/printer-api"

interface PrinterSettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

export function PrinterSettingsModal({ isOpen, onClose }: PrinterSettingsModalProps) {
  const { token } = useAuth()
  const [ip, setIp] = useState("192.168.1.200")
  const [port, setPort] = useState(9100)
  const [paperWidth, setPaperWidth] = useState(80)
  const [bridgeUrl, setBridgeUrl] = useState("http://localhost:3333")

  const [isLoading, setIsLoading] = useState(false)
  const [isTestingBridge, setIsTestingBridge] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [bridgeOnline, setBridgeOnline] = useState<boolean | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  // Check bridge status and load active configuration
  const checkStatusAndConfig = async (currentBridgeUrl: string) => {
    try {
      const bridgeStatus = await fetchBridgeStatus(currentBridgeUrl)
      if (bridgeStatus && bridgeStatus.status === "online") {
        setBridgeOnline(true)
        if (bridgeStatus.printerIp) {
          setIp(bridgeStatus.printerIp)
        }
        if (bridgeStatus.printerPort) {
          setPort(bridgeStatus.printerPort)
        }
        if (bridgeStatus.paperWidth) {
          setPaperWidth(bridgeStatus.paperWidth)
        }
      } else {
        setBridgeOnline(false)
      }
    } catch {
      setBridgeOnline(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      const savedBridge = getSavedPrintBridgeUrl()
      setBridgeUrl(savedBridge)
      setIsLoading(true)

      // 1. Check local print bridge
      checkStatusAndConfig(savedBridge)

      // 2. Load from server DB if available
      if (token) {
        getPrinterConfigApi(token)
          .then((config) => {
            if (config && config.ip) {
              setIp((prev) => (prev === "192.168.1.200" || !prev ? config.ip : prev))
              if (config.port) setPort(config.port)
              if (config.paperWidth) setPaperWidth(config.paperWidth)
            }
          })
          .catch((err) => {
            console.warn("Could not load printer config from server:", err)
          })
          .finally(() => setIsLoading(false))
      } else {
        setIsLoading(false)
      }
    }
  }, [isOpen, token])

  if (!isOpen) return null

  // Test Direct Local Printing via Bridge
  const handleTestBridge = async () => {
    setIsTestingBridge(true)
    setStatusMessage(null)
    const toastId = toast.loading(`Enviando prueba a ${bridgeUrl}...`, {
      icon: "🖨️",
    })

    try {
      savePrintBridgeUrl(bridgeUrl)

      // Update bridge config with the current typed IP before testing
      await updateBridgeConfig(bridgeUrl, {
        printerIp: ip.trim(),
        printerPort: Number(port) || 9100,
        paperWidth: Number(paperWidth) || 80,
      })

      const res = await printDirectViaBridge("/print/test", {
        ip: ip.trim(),
        port: Number(port) || 9100,
      })

      if (res.success) {
        toast.success(`¡Prueba exitosa! Impreso en ${ip.trim()}:${port}`, {
          id: toastId,
          icon: "✅",
        })
        setStatusMessage(`✅ Impresión de prueba ejecutada con éxito en la impresora ${ip.trim()}:${port}.`)
        setBridgeOnline(true)
      } else {
        toast.error(`Error: ${res.message}`, { id: toastId, duration: 6000 })
        setStatusMessage(`❌ Falló la conexión: ${res.message}`)
      }
    } catch (err: any) {
      toast.error(`Error conectando al puente: ${err.message}`, { id: toastId, duration: 6000 })
      setStatusMessage(`❌ No se pudo conectar a ${bridgeUrl} o la impresora ${ip.trim()}:${port} no respondió. Verifica que el Print Bridge esté iniciado y que la IP de la impresora sea correcta.`)
      setBridgeOnline(false)
    } finally {
      setIsTestingBridge(false)
    }
  }

  // Save Settings
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    // 1. Save local bridge URL in localStorage for this device
    savePrintBridgeUrl(bridgeUrl)

    // 2. Update local Print Bridge live configuration
    try {
      const bridgeRes = await updateBridgeConfig(bridgeUrl, {
        printerIp: ip.trim(),
        printerPort: Number(port) || 9100,
        paperWidth: Number(paperWidth) || 80,
      })
      if (bridgeRes.success) {
        setBridgeOnline(true)
      }
    } catch (err) {
      console.warn("Could not sync config with local print bridge:", err)
    }

    // 3. Save server printer IP if token available
    if (token && ip.trim()) {
      try {
        await updatePrinterConfigApi(token, {
          ip: ip.trim(),
          port: Number(port) || 9100,
          paperWidth: Number(paperWidth) || 80,
        })
      } catch (err: any) {
        console.warn("Could not update remote config:", err)
      }
    }

    setIsSaving(false)
    toast.success(`Configuración guardada (Impresora: ${ip.trim()}:${port})`, {
      icon: "💾",
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-lg w-full p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base text-zinc-900 dark:text-zinc-100">
                Impresora Térmica de Red
              </h2>
              <p className="text-xs text-zinc-500 font-medium">
                Configuración para PC y Celulares en el Local
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSave} className="space-y-4">
          {isLoading ? (
            <div className="py-8 flex items-center justify-center text-purple-600 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-xs font-semibold text-zinc-500">Cargando configuración...</span>
            </div>
          ) : (
            <>
              {/* Section 1: Local Print Bridge (For mobile and PC) */}
              <div className="p-4 rounded-2xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-purple-900 dark:text-purple-200">
                    <Smartphone className="w-4 h-4 text-purple-600" />
                    <span className="text-xs font-extrabold">Servidor de Impresión Local (Print Bridge)</span>
                  </div>

                  {bridgeOnline !== null && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase flex items-center gap-1 ${
                        bridgeOnline
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300"
                      }`}
                    >
                      <Radio className="w-3 h-3 animate-pulse" />
                      {bridgeOnline ? "Conectado" : "Sin Conexión"}
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Permite imprimir desde la web de Vercel en cualquier <strong>celular o computadora</strong> conectada al Wi-Fi del restaurante.
                </p>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    URL del Print Bridge
                  </label>
                  <div className="relative">
                    <Server className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      type="text"
                      value={bridgeUrl}
                      onChange={(e) => {
                        setBridgeUrl(e.target.value)
                        checkStatusAndConfig(e.target.value)
                      }}
                      placeholder="http://localhost:3333 o http://192.168.1.113:3333"
                      className="pl-9 font-mono text-xs font-semibold rounded-xl bg-white dark:bg-zinc-800"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-1">
                    * En la PC de Caja usa <code>http://localhost:3333</code>.<br />
                    * En los celulares de los mozos usa la IP de la PC de Caja (ej. <code>http://192.168.1.113:3333</code>).
                  </p>
                </div>

                {/* Direct Test Button */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                    Probar desde este dispositivo:
                  </span>
                  <Button
                    type="button"
                    onClick={handleTestBridge}
                    disabled={isTestingBridge}
                    size="sm"
                    className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs gap-1.5 h-8 px-3.5 shadow-sm cursor-pointer"
                  >
                    {isTestingBridge ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Probar Impresión</span>
                  </Button>
                </div>
              </div>

              {/* Section 2: Physical Printer Config */}
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Dirección IP de la Impresora Térmica
                  </label>
                  <div className="relative">
                    <Wifi className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      type="text"
                      value={ip}
                      onChange={(e) => setIp(e.target.value)}
                      placeholder="Ej: 192.168.1.200 o 192.168.1.100"
                      className="pl-9 font-mono text-sm font-semibold rounded-xl"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-1">
                    Ingresa la IP de tu impresora en tu red Wi-Fi (ej: <code>192.168.1.200</code>).
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Puerto TCP
                    </label>
                    <Input
                      type="number"
                      value={port}
                      onChange={(e) => setPort(Number(e.target.value))}
                      placeholder="9100"
                      className="font-mono text-sm font-semibold rounded-xl"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Ancho de Papel
                    </label>
                    <select
                      value={paperWidth}
                      onChange={(e) => setPaperWidth(Number(e.target.value))}
                      className="w-full h-9 px-3 text-sm font-semibold rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
                    >
                      <option value={80}>80 mm (Estándar)</option>
                      <option value={58}>58 mm (Pequeño)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Status Message */}
              {statusMessage && (
                <div
                  className={`p-3 rounded-2xl text-xs font-semibold ${
                    statusMessage.startsWith("✅")
                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60"
                      : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60"
                  }`}
                >
                  {statusMessage}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  className="rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-extrabold gap-2 px-5 shadow-md shadow-purple-600/30 cursor-pointer"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Guardar Configuración</span>
                </Button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  )
}
