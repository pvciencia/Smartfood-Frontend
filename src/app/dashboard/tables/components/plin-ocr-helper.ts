import { createWorker } from "tesseract.js"

export interface PlinOcrResult {
  operationNumber?: string
  date?: string
  amount?: string
  rawText: string
}

/**
 * Preprocesses receipt image using HTML5 Canvas to optimize OCR recognition:
 * 1. Rescales small resolution images (min width 1400px)
 * 2. Auto-detects Dark Mode by average luminance and inverts pixels to white background
 * 3. Applies contrast stretching & soft binarization
 */
export function preprocessPlinImageForOcr(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(dataUrl)
      return
    }

    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas")
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          resolve(dataUrl)
          return
        }

        // 1. Rescale for higher DPI text rendering if resolution is low
        const minWidth = 1400
        let targetWidth = img.width
        let targetHeight = img.height
        if (img.width < minWidth) {
          const scale = minWidth / img.width
          targetWidth = Math.round(img.width * scale)
          targetHeight = Math.round(img.height * scale)
        }

        canvas.width = targetWidth
        canvas.height = targetHeight
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

        const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight)
        const data = imageData.data

        // 2. Auto-detect Dark Mode by calculating average image luminance
        let totalLuminance = 0
        const totalPixels = data.length / 4

        for (let i = 0; i < data.length; i += 4) {
          totalLuminance += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
        }

        const avgLuminance = totalLuminance / totalPixels
        const isDarkMode = avgLuminance < 120 // Dark Mode detected

        // 3. Contrast Stretching & Inversion Filter
        const contrast = 60
        const factor = (259 * (contrast + 255)) / (255 * (259 - contrast))

        for (let i = 0; i < data.length; i += 4) {
          let r = data[i]
          let g = data[i + 1]
          let b = data[i + 2]

          // Invert dark mode screenshot into white background with dark text
          if (isDarkMode) {
            r = 255 - r
            g = 255 - g
            b = 255 - b
          }

          // Standard Luminance calculation
          const gray = 0.299 * r + 0.587 * g + 0.114 * b

          // Apply Contrast stretching
          let cGray = factor * (gray - 128) + 128
          if (cGray < 0) cGray = 0
          if (cGray > 255) cGray = 255

          // Soft binarization: Crisp white background, dark text
          const v = cGray > 175 ? 255 : cGray < 95 ? 0 : cGray
          data[i] = v
          data[i + 1] = v
          data[i + 2] = v
        }

        ctx.putImageData(imageData, 0, 0)
        resolve(canvas.toDataURL("image/png"))
      } catch (err) {
        console.warn("[PLIN OCR Preprocessing Warning]: Usando imagen original", err)
        resolve(dataUrl)
      }
    }

    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

export async function parsePlinReceipt(
  imageSource: string
): Promise<PlinOcrResult> {
  try {
    // 1. First Pass: Apply High-Contrast Binarization & Inversion Filter
    const processedImage = await preprocessPlinImageForOcr(imageSource)

    const worker = await createWorker("spa")
    const {
      data: { text },
    } = await worker.recognize(processedImage)
    await worker.terminate()

    console.log("====================================")
    console.log("[PLIN OCR RAW TEXT DETECTED (PROCESSED)]:")
    console.log(text)
    console.log("====================================")

    const cleanText = text.replace(/\r\n/g, "\n")
    const result: PlinOcrResult = {
      rawText: cleanText,
    }

    result.operationNumber = extractPlinOperationNumber(cleanText)
    result.date = extractPlinDate(cleanText)

    // 2. Second Pass Fallback: Process raw original image if any key field is missing
    if (!result.operationNumber || !result.date) {
      try {
        const fallbackWorker = await createWorker("spa")
        const {
          data: { text: fallbackText },
        } = await fallbackWorker.recognize(imageSource)
        await fallbackWorker.terminate()

        console.log("====================================")
        console.log("[PLIN OCR RAW TEXT DETECTED (RAW FALLBACK)]:")
        console.log(fallbackText)
        console.log("====================================")

        const cleanFallback = fallbackText.replace(/\r\n/g, "\n")
        if (!result.operationNumber) result.operationNumber = extractPlinOperationNumber(cleanFallback)
        if (!result.date) result.date = extractPlinDate(cleanFallback)
      } catch (fbErr) {
        console.warn("[PLIN OCR Fallback Pass Error]:", fbErr)
      }
    }

    // Extract amount if present (S/ 240.00 or S/ 1.00)
    const amountMatch = cleanText.match(/S\/\s*(\d+(?:\.\d{2})?)/i)
    if (amountMatch && amountMatch[1]) {
      result.amount = amountMatch[1]
    }

    console.log("[PLIN OCR FINAL PARSED RESULT]:", result)
    return result
  } catch (error) {
    console.error("Error al procesar comprobante Plin con OCR:", error)
    return {
      rawText: "",
    }
  }
}

/**
 * Robust extraction for Plin receipt date & time (Interbank, BBVA, etc.)
 * Supported formats:
 * - "30 Jul 2026 02:44 PM" (Interbank)
 * - "18 agosto 2026, 20:34 h" (BBVA)
 * - "12/08/2026 11:19" (Numeric)
 */
function extractPlinDate(cleanText: string): string | undefined {
  const lines = cleanText.split("\n")

  // Search for the line containing month abbreviations/names in Spanish
  const monthsPattern =
    /(?:ene|feb|mar|abr|may|jun|jul|ago|set|sep|oct|nov|dic|enero|febrero|marzo|abril|mayo|junio|julio|agosto|setiembre|septiembre|octubre|noviembre|diciembre)/i

  for (const line of lines) {
    if (monthsPattern.test(line)) {
      // Extract Day (\d{1,2}), Month ([a-z]{3,10}\.?), Year (\d{2,4})
      const dateMatch = line.match(
        /(?:^|[^\d])(\d{1,2})\s*([a-z]{3,10}\.?)\s*(\d{2,4})/i
      )
      if (dateMatch) {
        const day = dateMatch[1]
        const month = dateMatch[2]
        const year = dateMatch[3]

        // Look for time (e.g. 02:44 PM, 20:34 h, 11:19 a. m., 11:31 p. m.) in the line
        const timeMatch = line.match(
          /(\d{1,2}[:;\.]\d{2}(?:\s*(?:a\.?\s*m\.?|p\.?\s*m\.?|am|pm|h))?)/i
        )
        const timeStr = timeMatch ? timeMatch[1].trim() : ""

        if (timeStr) {
          return `${day} ${month} ${year} | ${timeStr}`
        }
        return `${day} ${month} ${year}`
      }
    }
  }

  // Global Regex Fallback
  const globalMatch = cleanText.match(
    /(?:^|[^\d])(\d{1,2})\s*([a-z]{3,10}\.?)\s*(\d{2,4})\b(?:\s*[\mid\|I\/-–—\.,]*\s*)?(\d{1,2}[:;\.]\d{2}(?:\s*(?:a\.?\s*m\.?|p\.?\s*m\.?|am|pm|h))?)?/i
  )
  if (globalMatch) {
    const day = globalMatch[1]
    const month = globalMatch[2]
    const year = globalMatch[3]
    const timeStr = globalMatch[4] ? globalMatch[4].trim() : ""
    if (timeStr) {
      return `${day} ${month} ${year} | ${timeStr}`
    }
    return `${day} ${month} ${year}`
  }

  // Numeric Date Fallback: 12/08/2026 11:19
  const numericDateMatch = cleanText.match(
    /(?:^|[^\d])(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}(?:\s+\d{1,2}[:;\.]\d{2}(?::\d{2})?(?:\s*(?:a\.?\s*m\.?|p\.?\s*m\.?|am|pm|h))?)?)/i
  )
  if (numericDateMatch && numericDateMatch[1]) {
    return numericDateMatch[1].trim()
  }

  return undefined
}

/**
 * Robust extraction for Operation Number in Plin (Interbank & BBVA)
 * - Interbank: 65078148 (Numeric)
 * - BBVA: 7B666E20AFEF (Alphanumeric / Hexadecimal)
 */
function extractPlinOperationNumber(cleanText: string): string | undefined {
  // Matches "Número de operación 7B666E20AFEF", "Código de operación: 65078148"
  const opMatch = cleanText.match(/(?:n[uú]mero|c[oó]digo|nro)[:\s\.]*de[:\s\.]*operaci[oó]n[:\s]*([A-Z0-9]{6,20})/i)
  if (opMatch && opMatch[1]) {
    return opMatch[1].trim()
  }

  // Generic "operación: 7B666E20AFEF"
  const altOpMatch = cleanText.match(/operaci[oó]n[:\s]*([A-Z0-9]{6,20})/i)
  if (altOpMatch && altOpMatch[1]) {
    return altOpMatch[1].trim()
  }

  // Fallback: search for 8-12 digit numbers in text
  const allNumbers = cleanText.match(/\b\d{7,12}\b/g)
  if (allNumbers && allNumbers.length > 0) {
    const nonPhoneOp = allNumbers.find((num) => !num.startsWith("9"))
    return nonPhoneOp || allNumbers[0]
  }

  return undefined
}
