/**
 * FoodCore Native Thermal Print Engine
 * 
 * Permite imprimir comandas de cocina y notas de venta directamente desde
 * navegadores web móviles (Android / iOS) y PC sin requerir ningún servidor
 * local de puente ni abrir puertos especiales.
 */

export interface ThermalComandaData {
  tableLabel: string
  roundNumber: number
  comandaNum?: number
  waiter: string
  sentAt?: string | Date
  lines: {
    qty: number
    name: string
    dishEntry?: string
    dishMain?: string
    notes?: string
  }[]
}

export interface ThermalTicketPayment {
  method: string
  amount: number
  receivedAmount?: number
  changeAmount?: number
  reference?: string
  securityCode?: string
  operationDate?: string
}

export interface ThermalTicketData {
  tableLabel: string
  customerName?: string
  customerDni?: string
  receiptType?: "BOLETA" | "FACTURA" | "NOTA"
  closedAt: string | Date
  totalAmount: number
  waiterName: string
  cashierName: string
  payment?: ThermalTicketPayment
  payments?: ThermalTicketPayment[]
  lines: {
    productName: string
    quantity: number
    unitPrice: number
    subtotal: number
    notes?: string
  }[]
}

/**
 * Escapes HTML characters for security
 */
function escapeHtml(str?: string | number): string {
  if (str === undefined || str === null) return ""
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
}

/**
 * Common CSS Styles for 80mm / 58mm Thermal Printers
 */
const THERMAL_STYLES = `
  @page {
    size: 80mm auto;
    margin: 0mm;
  }
  @media print {
    *, *:before, *:after {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      height: auto !important;
      min-height: 100% !important;
      background: #fff !important;
      color: #000 !important;
      overflow: visible !important;
      font-weight: bold !important;
    }
    .ticket-container {
      width: 72mm !important;
      max-width: 72mm !important;
      margin: 0 auto !important;
      padding: 2mm 1mm 8mm 1mm !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .comanda-item, .ticket-item {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  body {
    font-family: 'Courier New', Courier, monospace, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 13px;
    line-height: 1.25;
    color: #000;
    background: #fff;
    margin: 0;
    padding: 6px 4px;
    width: 72mm;
    max-width: 100%;
    font-weight: bold;
  }
  .ticket-container {
    width: 100%;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .comanda-item, .ticket-item {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .center { text-align: center; }
  .left { text-align: left; }
  .right { text-align: right; }
  .bold { font-weight: 900; }
  .uppercase { text-transform: uppercase; }
  
  .title {
    font-size: 16px;
    font-weight: 900;
    margin-bottom: 2px;
    text-transform: uppercase;
  }
  .big-mesa {
    font-size: 24px;
    font-weight: 900;
    margin: 3px 0;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .dish-title {
    font-size: 15px;
    font-weight: 900;
    text-transform: uppercase;
  }
  .total-highlight {
    font-size: 17px;
    font-weight: 900;
    text-transform: uppercase;
  }
  .separator {
    border-top: 1.5px dashed #000;
    margin: 5px 0;
  }
  .double-separator {
    border-top: 2px solid #000;
    margin: 5px 0;
  }
  .two-col {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 2px;
    font-weight: bold;
  }
  .three-col {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 2px;
    font-weight: bold;
  }
  .col-qty {
    width: 18%;
    font-weight: 900;
    text-transform: uppercase;
  }
  .col-desc {
    width: 54%;
    word-break: break-word;
    font-weight: 900;
    text-transform: uppercase;
  }
  .col-price {
    width: 28%;
    text-align: right;
    font-weight: 900;
    white-space: nowrap;
  }
  .indent-line {
    padding-left: 10px;
    font-size: 12px;
    margin-top: 1px;
    font-weight: bold;
  }
  .footer-text {
    text-align: center;
    font-size: 11px;
    margin-top: 8px;
    line-height: 1.3;
    font-weight: bold;
  }
  .cut-space {
    height: 25px;
  }
`

/**
 * Builds HTML for Kitchen Order Comanda
 */
export function buildComandaHtml(data: ThermalComandaData): string {
  const sentDate = data.sentAt ? new Date(data.sentAt) : new Date()
  const timeStr = sentDate.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: true })
  const dateStr = sentDate.toLocaleDateString("es-PE")

  const linesHtml = data.lines
    .map((l) => {
      const qtyStr = `${escapeHtml(l.qty || 1)} X`
      const nameStr = escapeHtml(l.name).toUpperCase()
      let subInfo = ""

      if (l.dishEntry || l.dishMain) {
        if (l.dishEntry) {
          subInfo += `<div class="indent-line bold"><b>• ENTRADA:</b> ${escapeHtml(l.dishEntry)}</div>`
        }
        if (l.dishMain) {
          subInfo += `<div class="indent-line bold"><b>• FONDO:</b> ${escapeHtml(l.dishMain)}</div>`
        }
      }
      if (l.notes) {
        subInfo += `<div class="indent-line bold"><b>(NOTA: ${escapeHtml(l.notes)})</b></div>`
      }

      return `
        <div class="comanda-item" style="margin-bottom: 5px; page-break-inside: avoid; break-inside: avoid;">
          <div class="dish-title">${qtyStr}&nbsp;&nbsp;${nameStr}</div>
          ${subInfo}
        </div>
      `
    })
    .join("")

  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Comanda - Mesa ${escapeHtml(data.tableLabel)}</title>
      <style>${THERMAL_STYLES}</style>
    </head>
    <body>
      <div class="ticket-container">
        <div class="center bold title uppercase">*** COMANDA DE COCINA ***</div>
        <div class="center big-mesa">MESA: ${escapeHtml(data.tableLabel).toUpperCase()}</div>
        <div class="center bold uppercase">RONDA: #${escapeHtml(data.roundNumber)} &nbsp;|&nbsp; COMANDA: #${escapeHtml(data.comandaNum || 1000 + data.roundNumber)}</div>
        
        <div class="separator"></div>
        <div class="two-col bold">
          <span class="uppercase"><b>MOZO:</b> ${escapeHtml(data.waiter || "Mozo").toUpperCase()}</span>
          <span class="uppercase"><b>HORA:</b> ${escapeHtml(timeStr)}</span>
        </div>
        <div class="two-col bold">
          <span class="uppercase"><b>FECHA:</b> ${escapeHtml(dateStr)}</span>
        </div>
        <div class="double-separator"></div>

        <!-- Platos -->
        <div style="padding: 2px 0;">
          ${linesHtml}
        </div>

        <div class="separator"></div>
        <div class="center bold uppercase footer-text">
          SMARTFOOD POS - COCINA
        </div>
        <div class="cut-space"></div>
      </div>
    </body>
    </html>
  `
}

/**
 * Builds HTML for Sales Receipt (Nota de Venta / Comprobante)
 */
export function buildTicketHtml(data: ThermalTicketData): string {
  const closedDate = data.closedAt ? new Date(data.closedAt) : new Date()
  const dateStr = closedDate.toLocaleDateString("es-PE")
  const timeStr = closedDate.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: true })

  // Lines
  const linesHtml = data.lines
    .map((l) => {
      const qtyStr = `${l.quantity || 1} X`
      const descStr = escapeHtml(l.productName).toUpperCase()
      const subtotalStr = `S/ ${(l.subtotal || l.unitPrice * (l.quantity || 1) || 0).toFixed(2)}`
      const notesHtml = l.notes ? `<div class="indent-line bold"><b>(NOTA: ${escapeHtml(l.notes)})</b></div>` : ""

      return `
        <div class="ticket-item" style="margin-bottom: 4px; page-break-inside: avoid; break-inside: avoid;">
          <div class="three-col">
            <span class="col-qty">${qtyStr}</span>
            <span class="col-desc">${descStr}</span>
            <span class="col-price">${subtotalStr}</span>
          </div>
          ${notesHtml}
        </div>
      `
    })
    .join("")

  // Payment Breakdown
  let paymentHtml = ""
  if (data.payments && data.payments.length > 0) {
    paymentHtml += `<div class="separator"></div>`
    paymentHtml += `<div class="bold uppercase" style="margin-bottom: 3px;">DETALLE DE PAGO(S):</div>`
    data.payments.forEach((p, idx) => {
      const method = (p.method || "EFECTIVO").toUpperCase()
      const label = data.payments!.length > 1 ? `PAGO ${idx + 1} (${escapeHtml(method)}):` : `MÉTODO (${escapeHtml(method)}):`
      paymentHtml += `
        <div class="two-col bold">
          <span class="uppercase"><b>${label}</b></span>
          <span class="bold">S/ ${Number(p.amount || 0).toFixed(2)}</span>
        </div>
      `
      if (p.receivedAmount) {
        paymentHtml += `
          <div class="indent-line two-col bold">
            <span><b>RECIBIDO:</b> S/ ${Number(p.receivedAmount).toFixed(2)}</span>
            <span><b>VUELTO:</b> S/ ${Number(p.changeAmount || 0).toFixed(2)}</span>
          </div>
        `
      }
      if (p.reference) {
        paymentHtml += `<div class="indent-line bold"><b>REF/OP:</b> ${escapeHtml(p.reference)}</div>`
      }
      if (p.securityCode) {
        paymentHtml += `<div class="indent-line bold"><b>CÓD. SEGURIDAD:</b> ${escapeHtml(p.securityCode)}</div>`
      }
    })
  } else if (data.payment) {
    const method = (data.payment.method || "EFECTIVO").toUpperCase()
    paymentHtml += `<div class="separator"></div>`
    paymentHtml += `
      <div class="two-col bold">
        <span class="uppercase"><b>MÉTODO DE PAGO:</b></span>
        <span class="bold uppercase">${escapeHtml(method)}</span>
      </div>
    `
    if (data.payment.receivedAmount) {
      paymentHtml += `
        <div class="two-col indent-line bold">
          <span><b>RECIBIDO:</b> S/ ${Number(data.payment.receivedAmount).toFixed(2)}</span>
          <span><b>VUELTO:</b> S/ ${Number(data.payment.changeAmount || 0).toFixed(2)}</span>
        </div>
      `
    }
    if (data.payment.reference) {
      paymentHtml += `<div class="indent-line bold"><b>REF / OP:</b> ${escapeHtml(data.payment.reference)}</div>`
    }
    if (data.payment.securityCode) {
      paymentHtml += `<div class="indent-line bold"><b>CÓD. SEGURIDAD:</b> ${escapeHtml(data.payment.securityCode)}</div>`
    }
  }

  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Ticket - Mesa ${escapeHtml(data.tableLabel)}</title>
      <style>${THERMAL_STYLES}</style>
    </head>
    <body>
      <div class="ticket-container">
        <div class="center bold title uppercase">RESTAURANTE ANTICUCHERÍA MATÍAS</div>
        <div class="center bold uppercase">
          ${
            data.receiptType === "FACTURA"
              ? "FACTURA ELECTRÓNICA"
              : data.receiptType === "BOLETA"
              ? "BOLETA DE VENTA ELECTRÓNICA"
              : "NOTA DE VENTA"
          }
        </div>
        <div class="center bold uppercase" style="font-size: 10px; margin-top: 1px;">
          ${
            data.receiptType === "FACTURA"
              ? `R.U.C. 20608542911 · F001-000${escapeHtml(data.tableLabel)}`
              : data.receiptType === "BOLETA"
              ? `R.U.C. 20608542911 · B001-000${escapeHtml(data.tableLabel)}`
              : `TICKET NV01-000${escapeHtml(data.tableLabel)}`
          }
        </div>
        <div class="double-separator"></div>

        <div class="two-col bold">
          <span class="uppercase"><b>MESA:</b></span>
          <span class="bold uppercase">${escapeHtml(data.tableLabel).toUpperCase()}</span>
        </div>
        ${
          data.receiptType === "FACTURA"
            ? `
          <div class="two-col bold">
            <span class="uppercase"><b>RUC:</b></span>
            <span class="bold uppercase">${escapeHtml(data.customerDni || "")}</span>
          </div>
          <div class="two-col bold">
            <span class="uppercase"><b>RAZÓN SOCIAL:</b></span>
            <span class="bold uppercase">${escapeHtml(data.customerName || "EMPRESA").toUpperCase()}</span>
          </div>
        `
            : data.receiptType === "BOLETA"
            ? `
          <div class="two-col bold">
            <span class="uppercase"><b>DNI:</b></span>
            <span class="bold uppercase">${escapeHtml(data.customerDni || "00000000")}</span>
          </div>
          <div class="two-col bold">
            <span class="uppercase"><b>CLIENTE:</b></span>
            <span class="bold uppercase">${escapeHtml(data.customerName || "CLIENTE").toUpperCase()}</span>
          </div>
        `
            : `
          <div class="two-col bold">
            <span class="uppercase"><b>CLIENTE:</b></span>
            <span class="bold uppercase">${escapeHtml(data.customerName || "PÚBLICO GENERAL").toUpperCase()}</span>
          </div>
          ${
            data.customerDni && data.customerDni !== "00000000"
              ? `
          <div class="two-col bold">
            <span class="uppercase"><b>DNI / RUC:</b></span>
            <span class="bold uppercase">${escapeHtml(data.customerDni)}</span>
          </div>`
              : ""
          }
        `
        }
        <div class="two-col bold">
          <span class="uppercase"><b>ATENDIDO POR:</b></span>
          <span class="bold uppercase">${escapeHtml(data.waiterName || "Mozo").toUpperCase()}</span>
        </div>
        ${data.cashierName ? `
        <div class="two-col bold">
          <span class="uppercase"><b>CAJERO:</b></span>
          <span class="bold uppercase">${escapeHtml(data.cashierName).toUpperCase()}</span>
        </div>` : ""}
        <div class="two-col bold">
          <span class="uppercase"><b>FECHA / HORA:</b></span>
          <span class="bold">${escapeHtml(dateStr)} ${escapeHtml(timeStr)}</span>
        </div>
        <div class="double-separator"></div>

        <div class="center bold uppercase" style="margin-bottom: 4px;">DETALLE DE CONSUMO</div>
        <div class="separator"></div>
        <div class="three-col bold uppercase" style="font-size: 11px; margin-bottom: 4px;">
          <span class="col-qty">CANT</span>
          <span class="col-desc">DESCRIPCIÓN</span>
          <span class="col-price">TOTAL</span>
        </div>
        <div class="separator"></div>

        ${linesHtml}

        <div class="double-separator"></div>
        ${
          data.receiptType === "FACTURA" || data.receiptType === "BOLETA"
            ? `
          <div class="two-col bold" style="font-size: 11px;">
            <span>OP. GRAVADA:</span>
            <span>S/ ${((data.totalAmount || 0) / 1.18).toFixed(2)}</span>
          </div>
          <div class="two-col bold" style="font-size: 11px;">
            <span>I.G.V. (18%):</span>
            <span>S/ ${((data.totalAmount || 0) - (data.totalAmount || 0) / 1.18).toFixed(2)}</span>
          </div>
          <div class="double-separator"></div>
          <div class="two-col total-highlight">
            <span>TOTAL A PAGAR:</span>
            <span>S/ ${(data.totalAmount || 0).toFixed(2)}</span>
          </div>
        `
            : `
          <div class="two-col total-highlight">
            <span>TOTAL PAGADO:</span>
            <span>S/ ${(data.totalAmount || 0).toFixed(2)}</span>
          </div>
        `
        }

        ${paymentHtml}

        <div class="double-separator"></div>
        <div class="footer-text bold uppercase">
          <div style="margin-top: 3px; font-weight: bold;">Restaurante Anticuchería Matías, gracias por su preferencia</div>
        </div>
        <div class="cut-space"></div>
      </div>
    </body>
    </html>
  `
}

/**
 * Triggers Native Print Dialog via Isolated Invisible Iframe
 */
export function printHtmlViaIframe(htmlContent: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      // Remove any leftover print iframes
      const existing = document.getElementById("foodcore-thermal-print-iframe")
      if (existing) {
        existing.remove()
      }

      const iframe = document.createElement("iframe")
      iframe.id = "foodcore-thermal-print-iframe"
      iframe.style.position = "fixed"
      iframe.style.right = "0"
      iframe.style.bottom = "0"
      iframe.style.width = "1px"
      iframe.style.height = "1px"
      iframe.style.opacity = "0.01"
      iframe.style.border = "0"
      iframe.setAttribute("aria-hidden", "true")

      document.body.appendChild(iframe)

      const doc = iframe.contentWindow?.document || iframe.contentDocument
      if (!doc) {
        throw new Error("No se pudo acceder al documento de impresión.")
      }

      doc.open()
      doc.write(htmlContent)
      doc.close()

      // Give browser time to parse CSS and render layout
      setTimeout(() => {
        try {
          iframe.contentWindow?.focus()
          iframe.contentWindow?.print()
          resolve(true)
        } catch (err) {
          console.error("Error disparando window.print:", err)
          resolve(false)
        } finally {
          // Cleanup safely after 60s so printer spooling is never cut off
          setTimeout(() => {
            if (iframe.parentNode) {
              iframe.parentNode.removeChild(iframe)
            }
          }, 60000)
        }
      }, 300)
    } catch (error) {
      console.error("Error en printHtmlViaIframe:", error)
      resolve(false)
    }
  })
}
