import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { DOCUMENT_TYPES, sanitizeFilename } from './formatters.js';

/**
 * Generates and downloads a multi-page A4 PDF from the rendered preview DOM node.
 * Ensures crisp resolution (scale 2) and consistent 210mm x 297mm pagination.
 */
export async function exportElementToPDF(element, doc) {
  if (!element) {
    throw new Error('Área de pré-visualização não encontrada.');
  }

  // Wait for images inside the preview to finish decoding
  const images = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise((res) => {
        img.onload = res;
        img.onerror = res;
      });
    })
  );

  // Render offscreen clone at unscaled A4 width (794px) so mobile zoom doesn't shrink PDF
  const clone = element.cloneNode(true);
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.width = '794px';
  container.style.background = '#ffffff';
  container.style.zIndex = '-1';

  clone.style.transform = 'none';
  clone.style.width = '794px';
  clone.style.maxWidth = '794px';
  clone.style.margin = '0';
  clone.style.boxShadow = 'none';
  clone.style.borderRadius = '0';

  container.appendChild(clone);
  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(clone, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      width: 794,
      windowWidth: 794,
      logging: false,
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pdfWidth = 210;
    const pdfHeight = 297;
    const marginY = 8; // top/bottom visual breathing room on extra pages
    const usableHeightMM = pdfHeight - marginY * 2;

    const imgWidthPx = canvas.width;
    const imgHeightPx = canvas.height;
    const pxPerMM = imgWidthPx / pdfWidth;
    const pageSliceHeightPx = Math.floor(usableHeightMM * pxPerMM);

    // If fits on 1 page cleanly (accounting for full 297mm)
    const fullPageHeightPx = Math.floor(pdfHeight * pxPerMM);

    if (imgHeightPx <= fullPageHeightPx) {
      const renderedHeightMM = (imgHeightPx * pdfWidth) / imgWidthPx;
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, renderedHeightMM, undefined, 'FAST');
    } else {
      // Slice canvas cleanly across multiple A4 pages
      let offsetY = 0;
      let pageIndex = 0;

      while (offsetY < imgHeightPx) {
        const sliceHeight = Math.min(pageSliceHeightPx, imgHeightPx - offsetY);
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = imgWidthPx;
        pageCanvas.height = sliceHeight;
        const ctx = pageCanvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0,
          offsetY,
          imgWidthPx,
          sliceHeight,
          0,
          0,
          imgWidthPx,
          sliceHeight
        );

        if (pageIndex > 0) {
          pdf.addPage();
        }

        const sliceHeightMM = (sliceHeight * pdfWidth) / imgWidthPx;
        const sliceData = pageCanvas.toDataURL('image/jpeg', 0.95);
        pdf.addImage(
          sliceData,
          'JPEG',
          0,
          pageIndex === 0 ? 0 : marginY,
          pdfWidth,
          sliceHeightMM,
          undefined,
          'FAST'
        );

        offsetY += sliceHeight;
        pageIndex += 1;
      }
    }

    const typeLabel = DOCUMENT_TYPES[doc?.type]?.shortLabel || 'Documento';
    const docNum = doc?.number || '001';
    const clientPart = doc?.client?.name ? `-${doc.client.name}` : '';
    const filename = `${sanitizeFilename(`${typeLabel}-${docNum}${clientPart}`)}.pdf`;

    pdf.save(filename);
    return filename;
  } finally {
    document.body.removeChild(container);
  }
}
