import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, type PDFFont, type PDFPage, StandardFonts, rgb } from "pdf-lib";

import type {
  DiplomaCodePlacement,
  DiplomaCustomFont,
  DiplomaNamePlacement,
  DiplomaTextAlign,
} from "@/app/(protected)/portal/certifications-records/_components/diploma-layout.types";

type DiplomaEntry = {
  recipientName: string;
  qrCodeDataUrl?: string | null;
  barcodeDataUrl?: string | null;
};

type GenerateDiplomaBatchPdfInput = {
  layoutUrl: string;
  entries: DiplomaEntry[];
  namePlacement: DiplomaNamePlacement;
  codePlacement: DiplomaCodePlacement;
  customFonts: DiplomaCustomFont[];
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// Student records are commonly stored in all caps. When uppercase output is
// disabled, render a conventional title-cased recipient name instead of
// passing that all-caps source value straight into the PDF.
const toTitleCase = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase()
    .replace(/(^|[\s'-])\p{L}/gu, (match) => match.toLocaleUpperCase());

async function fetchAsBytes(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Unable to load the diploma template.");
  return new Uint8Array(await response.arrayBuffer());
}

async function dataUrlToBytes(dataUrl: string) {
  const response = await fetch(dataUrl);
  return new Uint8Array(await response.arrayBuffer());
}

function hexToRgb(hex: string) {
  const normalized = hex.replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return rgb(0.012, 0.165, 0.051);
  return rgb(
    Number.parseInt(normalized.slice(0, 2), 16) / 255,
    Number.parseInt(normalized.slice(2, 4), 16) / 255,
    Number.parseInt(normalized.slice(4, 6), 16) / 255,
  );
}

async function resolveFont(
  document: PDFDocument,
  placement: DiplomaNamePlacement,
  customFonts: DiplomaCustomFont[],
) {
  const customFont = customFonts.find((font) => font.id === placement.fontFamily);
  if (customFont) {
    document.registerFontkit(fontkit);
    return document.embedFont(customFont.bytes);
  }

  const bold = placement.fontWeight === "bold";
  const italic = placement.fontStyle === "italic";
  const fonts =
    placement.fontFamily === "helvetica"
      ? [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.HelveticaOblique, StandardFonts.HelveticaBoldOblique]
      : placement.fontFamily === "courier"
        ? [StandardFonts.Courier, StandardFonts.CourierBold, StandardFonts.CourierOblique, StandardFonts.CourierBoldOblique]
        : [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBoldItalic];
  return document.embedFont(fonts[bold ? (italic ? 3 : 1) : italic ? 2 : 0]);
}

function fittedSize(text: string, font: PDFFont, maxSize: number, minSize: number, maxWidth: number) {
  let size = maxSize;
  while (size > minSize && font.widthOfTextAtSize(text, size) > maxWidth) size -= 1;
  return size;
}

function drawName({ page, text, font, size, placement }: { page: PDFPage; text: string; font: PDFFont; size: number; placement: DiplomaNamePlacement }) {
  const width = page.getWidth();
  const height = page.getHeight();
  const maxWidth = width * clamp(placement.maxWidthPercent, 10, 95) / 100;
  const centerX = width * clamp(placement.centerXPercent, 0, 100) / 100;
  const lineWidth = font.widthOfTextAtSize(text, size);
  const x = placement.textAlign === "left" ? centerX - maxWidth / 2 : placement.textAlign === "right" ? centerX + maxWidth / 2 - lineWidth : centerX - lineWidth / 2;
  const y = height - (height * clamp(placement.centerYPercent, 0, 100) / 100) - font.heightAtSize(size) / 2;
  const color = hexToRgb(placement.colorHex);
  page.drawText(text, { x, y, size, font, color });
  if (placement.underline) {
    page.drawLine({ start: { x, y: y - size * 0.12 }, end: { x: x + lineWidth, y: y - size * 0.12 }, thickness: Math.max(0.7, size * 0.05), color });
  }
}

export async function generateDiplomaBatchPdf({ layoutUrl, entries, namePlacement, codePlacement, customFonts }: GenerateDiplomaBatchPdfInput): Promise<Blob> {
  const templateBytes = await fetchAsBytes(layoutUrl);
  const batchDocument = await PDFDocument.create();

  for (const entry of entries) {
    const template = await PDFDocument.load(templateBytes.slice());
    const page = template.getPages()[0];
    const font = await resolveFont(template, namePlacement, customFonts);
    const recipientName = namePlacement.forceUppercase
      ? entry.recipientName.trim().toLocaleUpperCase()
      : toTitleCase(entry.recipientName);
    const shortestSide = Math.min(page.getWidth(), page.getHeight());
    // Diploma templates are normally landscape. Size recipient text from the
    // printable width so the Font Size control has a meaningful range.
    const size = fittedSize(recipientName, font, page.getWidth() * clamp(namePlacement.fontSizePercent, 1.5, 24) / 100, shortestSide * 0.025, page.getWidth() * clamp(namePlacement.maxWidthPercent, 10, 95) / 100);
    drawName({ page, text: recipientName, font, size, placement: namePlacement });

    if (codePlacement.qr.enabled && entry.qrCodeDataUrl) {
      const image = await template.embedPng(await dataUrlToBytes(entry.qrCodeDataUrl));
      const size = shortestSide * clamp(codePlacement.qr.sizePercent, 3, 35) / 100;
      page.drawImage(image, { x: page.getWidth() * codePlacement.qr.centerXPercent / 100 - size / 2, y: page.getHeight() - page.getHeight() * codePlacement.qr.centerYPercent / 100 - size / 2, width: size, height: size });
    }
    if (codePlacement.barcode.enabled && entry.barcodeDataUrl) {
      const image = await template.embedPng(await dataUrlToBytes(entry.barcodeDataUrl));
      const imageWidth = page.getWidth() * clamp(codePlacement.barcode.widthPercent, 5, 80) / 100;
      const imageHeight = page.getHeight() * clamp(codePlacement.barcode.heightPercent, 2, 30) / 100;
      page.drawImage(image, { x: page.getWidth() * codePlacement.barcode.centerXPercent / 100 - imageWidth / 2, y: page.getHeight() - page.getHeight() * codePlacement.barcode.centerYPercent / 100 - imageHeight / 2, width: imageWidth, height: imageHeight });
    }
    const personalized = await PDFDocument.load(await template.save());
    const [copiedPage] = await batchDocument.copyPages(personalized, [0]);
    batchDocument.addPage(copiedPage);
  }

  return new Blob([new Uint8Array(await batchDocument.save())], { type: "application/pdf" });
}
