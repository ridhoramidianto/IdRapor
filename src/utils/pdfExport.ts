import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { PaperSize, PrintPreferences } from '../types/rapor';

export const PAPER_DIMENSIONS_MM: Record<PaperSize, { width: number; height: number; cssSize: string }> = {
  A4: { width: 210, height: 297, cssSize: 'A4 portrait' },
  F4: { width: 215, height: 330, cssSize: '215mm 330mm' },
  Letter: { width: 215.9, height: 279.4, cssSize: 'letter portrait' },
};

export const SYSTEM_FONT_PRESETS: Array<{ label: string; value: string; category: string }> = [
  {
    label: 'Book Antiqua / Palatino (Resmi Rapor)',
    value: "'Book Antiqua', Palatino, 'Palatino Linotype', Georgia, serif",
    category: 'Serif',
  },
  {
    label: 'Times New Roman (Sistem)',
    value: "'Times New Roman', Times, serif",
    category: 'Serif',
  },
  {
    label: 'Georgia (Sistem)',
    value: 'Georgia, serif',
    category: 'Serif',
  },
  {
    label: 'Cambria (Sistem)',
    value: "Cambria, Georgia, serif",
    category: 'Serif',
  },
  {
    label: 'Garamond (Sistem)',
    value: "Garamond, 'Times New Roman', serif",
    category: 'Serif',
  },
  {
    label: 'Arial (Sistem)',
    value: 'Arial, Helvetica, sans-serif',
    category: 'Sans',
  },
  {
    label: 'Calibri (Sistem)',
    value: "Calibri, 'Segoe UI', Arial, sans-serif",
    category: 'Sans',
  },
  {
    label: 'Tahoma (Sistem)',
    value: 'Tahoma, Geneva, Verdana, sans-serif',
    category: 'Sans',
  },
  {
    label: 'Verdana (Sistem)',
    value: 'Verdana, Geneva, sans-serif',
    category: 'Sans',
  },
  {
    label: 'Segoe UI (Sistem)',
    value: "'Segoe UI', system-ui, -apple-system, sans-serif",
    category: 'Sans',
  },
  {
    label: 'DM Sans (Modern)',
    value: "'DM Sans', system-ui, sans-serif",
    category: 'Modern',
  },
  {
    label: 'Plus Jakarta Sans (Modern)',
    value: "'Plus Jakarta Sans', system-ui, sans-serif",
    category: 'Modern',
  },
];

export function resolveEffectiveFont(prefs: PrintPreferences): string {
  const custom = prefs.customFontName.trim();
  if (custom) {
    return `'${custom.replace(/['"]/g, '')}', ${prefs.fontFamily}`;
  }
  return prefs.fontFamily;
}

export function injectDynamicPageStyle(
  paperSize: PaperSize,
  orientation: 'portrait' | 'landscape' = 'portrait',
  marginCss = '0'
): () => void {
  const dim = PAPER_DIMENSIONS_MM[paperSize];
  const cssSize =
    orientation === 'landscape'
      ? `${dim.height}mm ${dim.width}mm`
      : dim.cssSize;
  const style = document.createElement('style');
  style.setAttribute('data-dynamic-print-page', 'true');
  style.textContent = `@media print { @page { size: ${cssSize}; margin: ${marginCss}; } }`;
  document.head.appendChild(style);
  return () => {
    style.remove();
  };
}

export async function exportSheetsToPdf(
  elements: HTMLElement[],
  paperSize: PaperSize,
  filename: string,
  onProgress?: (current: number, total: number) => void,
  orientation: 'portrait' | 'landscape' = 'portrait'
): Promise<void> {
  if (elements.length === 0) return;

  const baseDim = PAPER_DIMENSIONS_MM[paperSize];
  const dim =
    orientation === 'landscape'
      ? { width: baseDim.height, height: baseDim.width }
      : { width: baseDim.width, height: baseDim.height };

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: [dim.width, dim.height],
    compress: true,
  });

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  let isFirstPdfPage = true;

  for (let i = 0; i < elements.length; i++) {
    onProgress?.(i + 1, elements.length);
    const el = elements[i];

    // Temporarily ensure crisp clean capture without border/shadow
    const prevBoxShadow = el.style.boxShadow;
    const prevBorder = el.style.border;
    el.style.boxShadow = 'none';
    el.style.border = 'none';

    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: el.scrollWidth,
    });

    el.style.boxShadow = prevBoxShadow;
    el.style.border = prevBorder;

    const imgWidthMm = dim.width;
    const totalImgHeightMm = (canvas.height * imgWidthMm) / canvas.width;

    // Tolerance of 2mm so single-page sheets don't accidentally spill a blank trailing page
    if (totalImgHeightMm <= dim.height + 2) {
      if (!isFirstPdfPage) pdf.addPage([dim.width, dim.height], orientation);
      isFirstPdfPage = false;
      const imgData = canvas.toDataURL('image/jpeg', 0.96);
      const drawHeight = Math.min(totalImgHeightMm, dim.height);
      pdf.addImage(imgData, 'JPEG', 0, 0, imgWidthMm, drawHeight, undefined, 'FAST');
    } else {
      // Slice tall content across multiple PDF pages cleanly
      const pxPerMm = canvas.width / imgWidthMm;
      const pageHeightPx = Math.floor(dim.height * pxPerMm);
      let offsetY = 0;

      while (offsetY < canvas.height) {
        const sliceHeightPx = Math.min(pageHeightPx, canvas.height - offsetY);
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = sliceHeightPx;

        const ctx = pageCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
          ctx.drawImage(
            canvas,
            0,
            offsetY,
            canvas.width,
            sliceHeightPx,
            0,
            0,
            canvas.width,
            sliceHeightPx
          );
        }

        if (!isFirstPdfPage) pdf.addPage([dim.width, dim.height], orientation);
        isFirstPdfPage = false;

        const sliceHeightMm = (sliceHeightPx * imgWidthMm) / canvas.width;
        const pageData = pageCanvas.toDataURL('image/jpeg', 0.96);
        pdf.addImage(pageData, 'JPEG', 0, 0, imgWidthMm, sliceHeightMm, undefined, 'FAST');

        offsetY += sliceHeightPx;
      }
    }
  }

  pdf.save(filename);
}
