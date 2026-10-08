import { createWorker } from "tesseract.js"

export interface YapeOcrResult {
  operationNumber?: string
  securityCode?: string
  date?: string
  amount?: string
  rawText: string
}

/**
 * Preprocesses receipt image using HTML5 Canvas to optimize OCR recognition:
 * 1. Rescales small resolution images (min width 1400px)
 * 2. Converts image to Grayscale (Luminance formula)
 * 3. Applies contrast stretching & soft binarization to keep small date fonts crisp
 */
export function preprocessImageForOcr(dataUrl: string): Promise<string> {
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

        // 2. Grayscale & Contrast Stretching Filter
        const contrast = 60
        const factor = (259 * (contrast + 255)) / (255 * (259 - contrast))

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i]
          const g = data[i + 1]
          const b = data[i + 2]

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
        console.warn("[OCR Preprocessing Warning]: Usando imagen original como respaldo", err)
        resolve(dataUrl)
      }
    }

    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

export async function parseYapeReceipt(
  imageSource: string
): Promise<YapeOcrResult> {
  try {
    // 1. First Pass: Apply High-Contrast Binarization Filter
    const processedImage = await preprocessImageForOcr(imageSource)

    const worker = await createWorker("spa")
    const {
      data: { text },
    } = await worker.recognize(processedImage)
    await worker.terminate()

    console.log("====================================")
    console.log("[YAPE OCR RAW TEXT DETECTED (PROCESSED FILTRATED)]:")
    console.log(text)
    console.log("====================================")

    const cleanText = text.replace(/\r\n/g, "\n")
    const result: YapeOcrResult = {
      rawText: cleanText,
    }

    result.securityCode = extractSecurityCode(cleanText)
    result.operationNumber = extractOperationNumber(cleanText)
    result.date = extractDate(cleanText)

    // 2. Second Pass Fallback: Process raw original image if any key field is missing
    if (!result.operationNumber || !result.securityCode || !result.date) {
      try {
        const fallbackWorker = await createWorker("spa")
        const {
          data: { text: fallbackText },
        } = await fallbackWorker.recognize(imageSource)
        await fallbackWorker.terminate()

        console.log("====================================")
        console.log("[YAPE OCR RAW TEXT DETECTED (RAW FALLBACK)]:")
        console.log(fallbackText)
        console.log("====================================")

        const cleanFallback = fallbackText.replace(/\r\n/g, "\n")
        if (!result.securityCode) result.securityCode = extractSecurityCode(cleanFallback)
        if (!result.operationNumber) result.operationNumber = extractOperationNumber(cleanFallback)
        if (!result.date) result.date = extractDate(cleanFallback)
      } catch (fbErr) {
        console.warn("[OCR Fallback Pass Error]:", fbErr)
      }
    }

    // Extract amount if present
    const amountMatch = cleanText.match(/S\/\s*(\d+(?:\.\d{2})?)/i)
    if (amountMatch && amountMatch[1]) {
      result.amount = amountMatch[1]
    }

    console.log("[YAPE OCR FINAL PARSED RESULT]:", result)
    return result
  } catch (error) {
    console.error("Error al procesar la imagen con OCR:", error)
    return {
      rawText: "",
    }
  }
}

/**
 * Robust extraction for Yape / Plin receipt date & time
 * e.g. "12 ago. 2026 | 11:19 a. m.", "20 jul. 2026 | 02:19 p. m.", "17 dic. 2025 | 11:31 p. m."
 */
function extractDate(cleanText: string): string | undefined {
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

        // Look for time (e.g. 11:19 a. m., 02:19 p. m., 11:31 p. m., 11:19) in the line or full text
        const timeMatch = line.match(
          /(\d{1,2}[:;\.]\d{2}(?:\s*(?:a\.?\s*m\.?|p\.?\s*m\.?|am|pm))?)/i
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
    /(?:^|[^\d])(\d{1,2})\s*([a-z]{3,10}\.?)\s*(\d{2,4})\b(?:\s*[\mid\|I\/-–—\.]*\s*)?(\d{1,2}[:;\.]\d{2}(?:\s*(?:a\.?\s*m\.?|p\.?\s*m\.?|am|pm))?)?/i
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
    /(?:^|[^\d])(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}(?:\s+\d{1,2}[:;\.]\d{2}(?::\d{2})?(?:\s*(?:a\.?\s*m\.?|p\.?\s*m\.?|am|pm))?)?)/i
  )
  if (numericDateMatch && numericDateMatch[1]) {
    return numericDateMatch[1].trim()
  }

  return undefined
}

/**
 * Robust extraction for 3-digit Yape Security Code (e.g. "0 8 3", "8 3 1", "9 9 2")
 */
function extractSecurityCode(cleanText: string): string | undefined {
  // Find text region around SEGURIDAD or CÓDIGO
  const segIndex = cleanText.search(/SEGURIDAD|C[OÓ0]D[IÍ1]GO/i)
  let textToSearch = cleanText
  if (segIndex !== -1) {
    textToSearch = cleanText.substring(segIndex, segIndex + 250)
  }

  // Match 3 single characters (digits or common OCR digit typos like O/o/I/l/B/g) separated by spaces or newlines
  const match = textToSearch.match(/\b([0-9OobIgilB])\s+([0-9OobIgilB])\s+([0-9OobIgilB])\b/i)
  if (match) {
    const normalize = (c: string) => {
      if (/[Oo]/.test(c)) return "0"
      if (/[Iil|]/.test(c)) return "1"
      if (/B/.test(c)) return "8"
      if (/g/.test(c)) return "9"
      return c
    }
    return `${normalize(match[1])}${normalize(match[2])}${normalize(match[3])}`
  }

  // Fallback: match 3 contiguous digits in upper section before "DATOS DE LA TRANSACCIÓN"
  const upperSection = cleanText.split(/DATOS DE LA TRANSACCI[OÓ]N/i)[0] || cleanText
  const altMatch = upperSection.match(/\b(\d)\s*(\d)\s*(\d)\b/)
  if (altMatch && altMatch[1] && altMatch[2] && altMatch[3]) {
    return `${altMatch[1]}${altMatch[2]}${altMatch[3]}`
  }

  return undefined
}

/**
 * Robust extraction for Yape Operation Number (e.g. 19435083, 10827831, 26101992)
 */
function extractOperationNumber(cleanText: string): string | undefined {
  // Matches "Nro. de operación 26101992" or "operación 19435083"
  const opMatch = cleanText.match(/(?:operaci[oó]n|nro)[:\s]*(\d{7,10})/i)
  if (opMatch && opMatch[1]) {
    return opMatch[1]
  }

  // Fallback: search for 8 digit numbers in text
  const allNumbers = cleanText.match(/\b\d{8}\b/g)
  if (allNumbers && allNumbers.length > 0) {
    // Exclude phone numbers (Peru mobile phones start with 9)
    const nonPhoneOp = allNumbers.find((num) => !num.startsWith("9"))
    return nonPhoneOp || allNumbers[0]
  }

  return undefined
}
