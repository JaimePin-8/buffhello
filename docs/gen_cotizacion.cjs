const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, ShadingType, AlignmentType, HeadingLevel, BorderStyle,
  Header, Footer, PageNumber, PositionalTab, PositionalTabAlignment, PositionalTabLeader
} = require('docx')
const fs = require('fs')

const ORANGE = 'FF7A1A'
const CARBON = '1A1A1A'
const GRAY = '666666'
const LIGHT = 'F4EDDD'

const PAGE_W = 12240 // US Letter
const MARGIN = 1080
const CONTENT_W = PAGE_W - MARGIN * 2

const money = (n) => `$${n.toLocaleString('es-MX')}.00 MXN`

const hr = () => new Paragraph({
  border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'DDDDDD' } },
  spacing: { after: 200 }
})

const items = [
  { d: 'Diseño UI/UX y sistema de marca', sub: 'Paleta de color, tipografía, componentes y guía visual "Urban Gridiron" aplicados a todo el sitio.', p: 3000 },
  { d: 'Sitio web público (Home, Menú, Sucursales)', sub: 'Landing responsive mobile-first con animaciones, carrusel de destacados, testimonios y mapas embebidos de ambas sucursales.', p: 6000 },
  { d: 'Sistema de carrito y pedidos en línea', sub: 'Carrito persistente, selector de sucursal obligatorio, checkout con pago con tarjeta o pago en caja, y confirmación de pedido.', p: 4500 },
  { d: 'Paneles de administración en tiempo real', sub: 'Un panel independiente por sucursal (Oriente / Ramos Arizpe): pedidos en vivo, cambio de estatus, pausar recepción, disponibilidad de productos e historial.', p: 3500 }
]
const subtotal = items.reduce((s, i) => s + i.p, 0)
const descuento = subtotal - 10000
const total = 10000

function itemRow(it, i) {
  return new TableRow({
    children: [
      new TableCell({
        width: { size: CONTENT_W - 2200, type: WidthType.DXA },
        shading: i % 2 ? { type: ShadingType.CLEAR, fill: 'FBF8F2' } : undefined,
        margins: { top: 140, bottom: 140, left: 160, right: 160 },
        children: [
          new Paragraph({ children: [new TextRun({ text: it.d, bold: true, size: 21, color: CARBON })] }),
          new Paragraph({ spacing: { before: 40 }, children: [new TextRun({ text: it.sub, size: 18, color: GRAY })] })
        ]
      }),
      new TableCell({
        width: { size: 2200, type: WidthType.DXA },
        shading: i % 2 ? { type: ShadingType.CLEAR, fill: 'FBF8F2' } : undefined,
        margins: { top: 140, bottom: 140, left: 160, right: 160 },
        verticalAlign: 'center',
        children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: money(it.p), bold: true, size: 21, color: CARBON })] })]
      })
    ]
  })
}

function totalRow(label, value, opts = {}) {
  return new TableRow({
    children: [
      new TableCell({
        width: { size: CONTENT_W - 2200, type: WidthType.DXA },
        margins: { top: 100, bottom: 100, left: 160, right: 160 },
        borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
        children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: label, bold: !!opts.bold, size: opts.big ? 24 : 20, color: opts.color || CARBON })] })]
      }),
      new TableCell({
        width: { size: 2200, type: WidthType.DXA },
        margins: { top: 100, bottom: 100, left: 160, right: 160 },
        borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
        children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: value, bold: !!opts.bold, size: opts.big ? 24 : 20, color: opts.color || CARBON })] })]
      })
    ]
  })
}

function bullet(text) {
  return new Paragraph({
    numbering: { reference: 'free-list', level: 0 },
    spacing: { after: 100 },
    children: [new TextRun({ text, size: 21, color: CARBON })]
  })
}

const doc = new Document({
  numbering: {
    config: [{
      reference: 'free-list',
      levels: [{ level: 0, format: 'bullet', text: '✓', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 260 } }, run: { color: '2E7D32', bold: true } } }]
    }]
  },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 15840 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
    headers: {
      default: new Header({
        children: [new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'EEEEEE' } },
          children: [new TextRun({ text: 'NURA — Agencia Web', size: 16, color: 'AAAAAA' })]
        })]
      })
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: 'Nura Agencia Web · Saltillo, Coahuila · ', size: 15, color: 'AAAAAA' }),
            new TextRun({ text: 'Página ', size: 15, color: 'AAAAAA' }),
            new TextRun({ children: [PageNumber.CURRENT], size: 15, color: 'AAAAAA' })
          ]
        })]
      })
    },
    children: [
      // ── Encabezado ──
      new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: 'NURA', bold: true, size: 40, color: CARBON, font: 'Arial' }), new TextRun({ text: '  agencia web', size: 22, color: ORANGE, italics: true })] }),
      new Paragraph({ spacing: { after: 260 }, children: [new TextRun({ text: 'Saltillo, Coahuila · @nuraweb.mx', size: 18, color: GRAY })] }),

      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 100, after: 60 },
        children: [new TextRun({ text: 'COTIZACIÓN DE PROYECTO', bold: true, size: 32, color: ORANGE })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 300 },
        children: [new TextRun({ text: 'Sitio Web y Sistema de Pedidos en Línea — BUFFHELLO', bold: true, size: 24, color: CARBON })]
      }),

      // ── Datos ──
      new Table({
        width: { size: CONTENT_W, type: WidthType.DXA },
        columnWidths: [CONTENT_W / 2, CONTENT_W / 2],
        borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
        rows: [new TableRow({ children: [
          new TableCell({ width: { size: CONTENT_W / 2, type: WidthType.DXA }, children: [
            new Paragraph({ children: [new TextRun({ text: 'CLIENTE', bold: true, size: 16, color: GRAY })] }),
            new Paragraph({ children: [new TextRun({ text: 'Buffhello — Alitas & Burgers', bold: true, size: 20, color: CARBON })] }),
            new Paragraph({ children: [new TextRun({ text: 'Sucursales Saltillo Oriente y Ramos Arizpe', size: 18, color: GRAY })] })
          ]}),
          new TableCell({ width: { size: CONTENT_W / 2, type: WidthType.DXA }, children: [
            new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'FECHA', bold: true, size: 16, color: GRAY })] }),
            new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: '10 de julio de 2026', size: 20, color: CARBON })] }),
            new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 60 }, children: [new TextRun({ text: 'FOLIO NURA-2026-014', size: 16, color: GRAY })] })
          ]})
        ]})]
      }),

      new Paragraph({ spacing: { before: 340, after: 160 }, children: [new TextRun({ text: 'Concepto', bold: true, size: 24, color: CARBON })] }),

      // ── Tabla de partidas ──
      new Table({
        width: { size: CONTENT_W, type: WidthType.DXA },
        columnWidths: [CONTENT_W - 2200, 2200],
        rows: [
          new TableRow({
            tableHeader: true,
            children: [
              new TableCell({ width: { size: CONTENT_W - 2200, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, fill: CARBON }, margins: { top: 100, bottom: 100, left: 160, right: 160 }, children: [new Paragraph({ children: [new TextRun({ text: 'DESCRIPCIÓN', bold: true, size: 18, color: 'FFFFFF' })] })] }),
              new TableCell({ width: { size: 2200, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, fill: CARBON }, margins: { top: 100, bottom: 100, left: 160, right: 160 }, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'PRECIO', bold: true, size: 18, color: 'FFFFFF' })] })] })
            ]
          }),
          ...items.map(itemRow)
        ]
      }),

      new Paragraph({ spacing: { before: 200 }, children: [] }),
      new Table({
        width: { size: CONTENT_W, type: WidthType.DXA },
        columnWidths: [CONTENT_W - 2200, 2200],
        borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
        rows: [
          totalRow('Subtotal', money(subtotal)),
          totalRow('Descuento de lanzamiento', `– ${money(descuento)}`, { color: 'C0392B' }),
          totalRow('TOTAL A PAGAR', money(total), { bold: true, big: true, color: ORANGE })
        ]
      }),

      // ── Nota de descuento ──
      new Paragraph({
        spacing: { before: 260, after: 260 },
        border: { left: { style: BorderStyle.SINGLE, size: 24, color: ORANGE } },
        shading: { type: ShadingType.CLEAR, fill: LIGHT },
        children: [new TextRun({ text: '   Precio de lista: ' + money(subtotal) + '.  Con el descuento de lanzamiento aplicado, el total a pagar por el proyecto completo es de ' + money(total) + '.', size: 20, color: CARBON, italics: true })]
      }),

      // ── Incluido gratis ──
      new Paragraph({ spacing: { before: 200, after: 140 }, children: [new TextRun({ text: 'Incluido sin costo adicional', bold: true, size: 24, color: CARBON })] }),
      bullet('Conexión de la pasarela de pago en línea a una cuenta bancaria real (Stripe / Conekta / Mercado Pago) — GRATIS.'),
      bullet('Implementación de pedidos a domicilio vía Rappi y DiDi Food — GRATIS.'),

      new Paragraph({ spacing: { before: 300, after: 100 }, children: [new TextRun({ text: 'Estado actual del proyecto', bold: true, size: 24, color: CARBON })] }),
      new Paragraph({ spacing: { after: 260 }, children: [new TextRun({ text: 'El sitio ya está desarrollado, probado y activo 24/7 para revisión en: ', size: 21, color: CARBON }), new TextRun({ text: 'https://buffhello.onrender.com', size: 21, color: ORANGE, bold: true })] }),

      hr(),
      new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: 'Condiciones', bold: true, size: 20, color: CARBON })] }),
      new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: '• Vigencia de esta cotización: 15 días naturales a partir de la fecha de emisión.', size: 18, color: GRAY })] }),
      new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: '• Precio en pesos mexicanos (MXN). No incluye costos de hosting con dominio propio ni comisiones de terceros (pasarela de pago, Rappi, DiDi).', size: 18, color: GRAY })] }),
      new Paragraph({ spacing: { after: 260 }, children: [new TextRun({ text: '• Incluye una ronda de ajustes menores posteriores a la entrega.', size: 18, color: GRAY })] }),

      new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: '¡Gracias por confiar en Nura! 🍗', bold: true, size: 22, color: ORANGE })] })
    ]
  }]
})

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(__dirname + '/Cotizacion_Buffhello.docx', buf)
  console.log('OK')
})
