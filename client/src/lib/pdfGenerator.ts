import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface PDFData {
  type: string;
  metadata: {
    title: string;
    generatedDate: string;
    caseReference: string;
    totalRecords: number;
    actionableEvidence: number;
    actionabilityRate: number;
  };
  statistics: {
    total: number;
    actionable: number;
    strengthDistribution: {
      weak: number;
      moderate: number;
      strong: number;
      conclusive: number;
    };
    categoryBreakdown: Record<string, number>;
  };
  sampleEvidence: Array<{
    id: string;
    recordType: string;
    timestamp: Date;
    legalStrength: string | null;
    description: string | null;
  }>;
  narrative: {
    summary: string;
    keyPoints: string[];
  };
}

export function generateLegalPDF(data: PDFData) {
  const doc = new jsPDF();
  let yPos = 20;

  // Page setup
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentWidth = pageWidth - (margin * 2);

  // Neon cyan accent color
  const accentColor: [number, number, number] = [0, 255, 255];
  const magentaColor: [number, number, number] = [255, 0, 255];

  // Title
  doc.setFontSize(20);
  doc.setTextColor(...accentColor);
  doc.text(data.metadata.title, pageWidth / 2, yPos, { align: 'center' });
  yPos += 15;

  // Metadata
  doc.setFontSize(10);
  doc.setTextColor(150, 150, 150);
  doc.text(`Generated: ${new Date(data.metadata.generatedDate).toLocaleString()}`, margin, yPos);
  yPos += 5;
  doc.text(`Case Reference: ${data.metadata.caseReference}`, margin, yPos);
  yPos += 5;
  doc.text(`Total Evidence Records: ${data.metadata.totalRecords.toLocaleString()}`, margin, yPos);
  yPos += 5;
  doc.text(`Actionable Evidence: ${data.metadata.actionableEvidence.toLocaleString()} (${data.metadata.actionabilityRate}%)`, margin, yPos);
  yPos += 15;

  // Line separator
  doc.setDrawColor(...accentColor);
  doc.line(margin, yPos, pageWidth - margin, yPos);
  yPos += 10;

  // Executive Summary
  doc.setFontSize(14);
  doc.setTextColor(...magentaColor);
  doc.text('EXECUTIVE SUMMARY', margin, yPos);
  yPos += 10;

  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  const summaryLines = doc.splitTextToSize(data.narrative.summary, contentWidth);
  doc.text(summaryLines, margin, yPos);
  yPos += summaryLines.length * 5 + 10;

  // Key Points
  doc.setFontSize(12);
  doc.setTextColor(...magentaColor);
  doc.text('KEY FINDINGS', margin, yPos);
  yPos += 10;

  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  data.narrative.keyPoints.forEach((point, index) => {
    const bullet = `• ${point}`;
    const lines = doc.splitTextToSize(bullet, contentWidth);
    
    // Check if we need a new page
    if (yPos + (lines.length * 5) > doc.internal.pageSize.getHeight() - 20) {
      doc.addPage();
      yPos = 20;
    }
    
    doc.text(lines, margin, yPos);
    yPos += lines.length * 5 + 3;
  });

  yPos += 10;

  // Statistics Table
  if (yPos > doc.internal.pageSize.getHeight() - 80) {
    doc.addPage();
    yPos = 20;
  }

  doc.setFontSize(12);
  doc.setTextColor(...magentaColor);
  doc.text('EVIDENCE STATISTICS', margin, yPos);
  yPos += 10;

  autoTable(doc, {
    startY: yPos,
    head: [['Category', 'Count', 'Percentage']],
    body: [
      ['Total Records', data.statistics.total.toLocaleString(), '100%'],
      ['Actionable Evidence', data.statistics.actionable.toLocaleString(), `${data.metadata.actionabilityRate}%`],
      ['Conclusive', data.statistics.strengthDistribution.conclusive.toLocaleString(), 
        `${Math.round((data.statistics.strengthDistribution.conclusive / data.statistics.total) * 100)}%`],
      ['Strong', data.statistics.strengthDistribution.strong.toLocaleString(), 
        `${Math.round((data.statistics.strengthDistribution.strong / data.statistics.total) * 100)}%`],
      ['Moderate', data.statistics.strengthDistribution.moderate.toLocaleString(), 
        `${Math.round((data.statistics.strengthDistribution.moderate / data.statistics.total) * 100)}%`],
      ['Weak', data.statistics.strengthDistribution.weak.toLocaleString(), 
        `${Math.round((data.statistics.strengthDistribution.weak / data.statistics.total) * 100)}%`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [0, 255, 255], textColor: [0, 0, 0] },
    margin: { left: margin, right: margin },
  });

  yPos = (doc as any).lastAutoTable.finalY + 15;

  // Sample Evidence Table
  if (data.sampleEvidence.length > 0) {
    if (yPos > doc.internal.pageSize.getHeight() - 100) {
      doc.addPage();
      yPos = 20;
    }

    doc.setFontSize(12);
    doc.setTextColor(...magentaColor);
    doc.text('SAMPLE EVIDENCE (Top 20 Records)', margin, yPos);
    yPos += 10;

    const evidenceRows = data.sampleEvidence.slice(0, 20).map(record => [
      record.id.slice(0, 20) + '...',
      record.recordType,
      new Date(record.timestamp).toLocaleDateString(),
      record.legalStrength || 'N/A',
      (record.description || 'No description').substring(0, 50) + '...'
    ]);

    autoTable(doc, {
      startY: yPos,
      head: [['ID', 'Type', 'Date', 'Strength', 'Description']],
      body: evidenceRows,
      theme: 'grid',
      headStyles: { fillColor: [255, 0, 255], textColor: [255, 255, 255] },
      margin: { left: margin, right: margin },
      styles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 30 },
        1: { cellWidth: 25 },
        2: { cellWidth: 25 },
        3: { cellWidth: 20 },
        4: { cellWidth: 'auto' }
      }
    });
  }

  // Footer on last page
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `Page ${i} of ${pageCount} | ${data.metadata.caseReference}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    );
  }

  // Generate filename
  const filename = `Evidence_Legal_${data.type === 'comprehensive' ? 'Comprehensive' : 'Summary'}_${new Date().toISOString().split('T')[0]}.pdf`;

  // Download
  doc.save(filename);

  return filename;
}
