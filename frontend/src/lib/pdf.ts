import { jsPDF } from "jspdf";
import type { Brief, FeatureItem, PlanPhase, TechItem } from "../types";
import { formatDate } from "./utils";

type RGB = [number, number, number];
type PdfFontStyle = "normal" | "bold" | "italic";

const COLORS: Record<string, RGB> = {
  ink: [13, 16, 36],
  inkSoft: [42, 48, 76],
  slate: [71, 82, 110],
  muted: [122, 130, 156],
  line: [224, 227, 238],
  brand: [85, 66, 228],
  brandBright: [106, 88, 247],
  brandSoft: [237, 234, 255],
  surface: [248, 248, 252],
  lime: [200, 245, 106],
  white: [255, 255, 255],
  mintSoft: [226, 248, 236],
  mint: [5, 122, 85],
  skySoft: [224, 242, 254],
  sky: [3, 105, 161],
};

const CHAR_MAP: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201A": "'",
  "\u201B": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u201E": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\u2212": "-",
  "\u2026": "...",
  "\u00A0": " ",
  "\u2022": "-",
  "\u2192": "->",
  "\u00D7": "x",
};

function pdfText(input: string): string {
  let output = input ?? "";
  for (const [from, to] of Object.entries(CHAR_MAP)) {
    output = output.split(from).join(to);
  }
  return output
    .replace(/\r\n/g, "\n")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "hackathon-brief";
}

function priorityColors(priority: FeatureItem["priority"]): { bg: RGB; fg: RGB } {
  if (priority === "Should-have") return { bg: COLORS.skySoft, fg: COLORS.sky };
  if (priority === "Delight") return { bg: COLORS.mintSoft, fg: COLORS.mint };
  return { bg: COLORS.brandSoft, fg: COLORS.brand };
}

class BriefPdfWriter {
  doc: jsPDF;
  y = 0;
  readonly pageWidth = 595.28;
  readonly pageHeight = 841.89;
  readonly mx = 48;
  readonly cw: number;
  readonly bottomLimit: number;
  readonly footerY: number;
  readonly brief: Brief;

  constructor(brief: Brief) {
    this.brief = brief;
    this.doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
    this.cw = this.pageWidth - this.mx * 2;
    this.footerY = this.pageHeight - 42;
    this.bottomLimit = this.footerY - 20;
    this.doc.setProperties({
      title: `${pdfText(brief.title)} - Hackathon Project Brief`,
      subject: "AI-generated hackathon project brief",
      author: "HackBrief AI",
      keywords: "hackathon, project brief, AI, requirements, implementation plan",
      creator: "HackBrief AI",
    });
  }

  private setFont(style: PdfFontStyle, size: number, color: RGB) {
    this.doc.setFont("helvetica", style);
    this.doc.setFontSize(size);
    this.doc.setTextColor(color[0], color[1], color[2]);
  }

  private wrap(text: string, width: number, size: number, style: PdfFontStyle): string[] {
    this.doc.setFont("helvetica", style);
    this.doc.setFontSize(size);
    const clean = pdfText(text);
    if (!clean) return [];
    return this.doc.splitTextToSize(clean, width) as string[];
  }

  private fill(color: RGB) {
    this.doc.setFillColor(color[0], color[1], color[2]);
  }

  private stroke(color: RGB) {
    this.doc.setDrawColor(color[0], color[1], color[2]);
  }

  newPage() {
    this.doc.addPage();
    this.drawRunningHeader();
    this.y = 66;
  }

  ensureSpace(height: number) {
    if (this.y + height > this.bottomLimit) {
      this.newPage();
    }
  }

  private drawTopBar() {
    this.fill(COLORS.brand);
    this.doc.rect(0, 0, this.pageWidth, 6, "F");
    this.fill(COLORS.brandBright);
    this.doc.rect(this.pageWidth - 132, 0, 66, 6, "F");
    this.fill(COLORS.lime);
    this.doc.rect(this.pageWidth - 66, 0, 66, 6, "F");
  }

  private drawRunningHeader() {
    this.drawTopBar();
    const title = pdfText(this.brief.title);
    const shortTitle = title.length > 46 ? `${title.slice(0, 43)}...` : title;
    this.setFont("bold", 8.6, COLORS.ink);
    this.doc.text("HackBrief AI", this.mx, 36);
    this.setFont("normal", 8.2, COLORS.muted);
    this.doc.text(shortTitle, this.pageWidth - this.mx, 36, { align: "right" });
    this.stroke(COLORS.line);
    this.doc.setLineWidth(0.7);
    this.doc.line(this.mx, 47, this.pageWidth - this.mx, 47);
  }

  drawCover() {
    this.drawTopBar();
    // Brand mark
    this.fill(COLORS.brand);
    this.doc.roundedRect(this.mx, 32, 24, 24, 7, 7, "F");
    this.fill(COLORS.lime);
    this.doc.circle(this.mx + 19.5, 35.5, 3.2, "F");
    this.setFont("bold", 12.5, COLORS.white);
    this.doc.text("B", this.mx + 8.3, 48.4);
    this.setFont("bold", 10.5, COLORS.ink);
    this.doc.text("HackBrief AI", this.mx + 33, 43);
    this.setFont("normal", 8.3, COLORS.muted);
    this.doc.text("From vague idea to submission-ready brief", this.mx + 33, 54.5);
    this.setFont("bold", 8.2, COLORS.brand);
    this.doc.text("PROJECT BRIEF", this.pageWidth - this.mx, 43, { align: "right" });
    this.setFont("normal", 8.2, COLORS.muted);
    this.doc.text(formatDate(this.brief.generatedAt), this.pageWidth - this.mx, 54.5, { align: "right" });
    this.stroke(COLORS.line);
    this.doc.setLineWidth(0.8);
    this.doc.line(this.mx, 68, this.pageWidth - this.mx, 68);

    this.y = 92;
    this.setFont("bold", 8.2, COLORS.brand);
    this.doc.text("HACKATHON PROJECT BRIEF", this.mx, this.y + 8);
    this.y += 19;

    const titleLines = this.wrap(this.brief.title, this.cw - 16, 27, "bold");
    for (const line of titleLines) {
      this.ensureSpace(34);
      this.setFont("bold", 27, COLORS.ink);
      this.doc.text(line, this.mx, this.y + 26);
      this.y += 32;
    }

    this.y += 2;
    const taglineLines = this.wrap(this.brief.tagline, this.cw - 30, 12, "italic");
    for (const line of taglineLines) {
      this.ensureSpace(18);
      this.setFont("italic", 12, COLORS.slate);
      this.doc.text(line, this.mx, this.y + 12);
      this.y += 17;
    }

    this.y += 11;
    this.drawMetaPills([
      "Status: Ready to submit",
      `Generated: ${formatDate(this.brief.generatedAt)}`,
      "Sections: 8",
    ]);
    this.y += 6;
  }

  private drawMetaPills(items: string[]) {
    const h = 22;
    const gap = 8;
    const padX = 11;
    let x = this.mx;
    this.ensureSpace(h + 8);
    items.forEach((item, index) => {
      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(7.8);
      const text = pdfText(item).toUpperCase();
      const w = this.doc.getTextWidth(text) + padX * 2;
      if (x + w > this.mx + this.cw) {
        x = this.mx;
        this.y += h + 7;
        this.ensureSpace(h + 6);
      }
      const primary = index === 0;
      this.fill(primary ? COLORS.ink : COLORS.surface);
      this.doc.roundedRect(x, this.y, w, h, 11, 11, "F");
      if (!primary) {
        this.stroke(COLORS.line);
        this.doc.setLineWidth(0.6);
        this.doc.roundedRect(x, this.y, w, h, 11, 11, "S");
      }
      this.setFont("bold", 7.5, primary ? COLORS.white : COLORS.slate);
      this.doc.text(text, x + padX, this.y + 14.2);
      x += w + gap;
    });
    this.y += h;
  }

  sectionHeading(index: number, title: string) {
    this.y += 14;
    this.ensureSpace(78);
    const top = this.y;
    this.setFont("bold", 8.8, COLORS.brand);
    this.doc.text(String(index).padStart(2, "0"), this.mx, top + 13);
    this.setFont("bold", 14.5, COLORS.ink);
    this.doc.text(pdfText(title), this.mx + 26, top + 13.5);
    this.stroke(COLORS.line);
    this.doc.setLineWidth(0.75);
    this.doc.line(this.mx, top + 24, this.mx + this.cw, top + 24);
    this.y = top + 38;
  }

  paragraph(
    text: string,
    options: {
      size?: number;
      style?: PdfFontStyle;
      color?: RGB;
      lineHeight?: number;
      x?: number;
      width?: number;
      gapAfter?: number;
    } = {},
  ) {
    const {
      size = 9.9,
      style = "normal",
      color = COLORS.slate,
      lineHeight = 15.4,
      x = this.mx,
      width = this.cw,
      gapAfter = 6,
    } = options;
    const blocks = pdfText(text)
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean);
    if (blocks.length === 0) return;
    blocks.forEach((block, blockIndex) => {
      const lines = this.wrap(block, width, size, style);
      for (const line of lines) {
        if (this.y + lineHeight > this.bottomLimit) this.newPage();
        this.setFont(style, size, color);
        this.doc.text(line, x, this.y + size);
        this.y += lineHeight;
      }
      if (blockIndex < blocks.length - 1) this.y += 5;
    });
    this.y += gapAfter;
  }

  numberedList(items: string[]) {
    const lineHeight = 15.4;
    const size = 9.9;
    const textX = this.mx + 25;
    const width = this.cw - 25;
    items.forEach((item, index) => {
      const lines = this.wrap(item, width, size, "normal");
      if (lines.length === 0) return;
      this.ensureSpace(Math.min(lines.length, 2) * lineHeight + 6);
      lines.forEach((line, lineIndex) => {
        if (this.y + lineHeight > this.bottomLimit) this.newPage();
        const baseline = this.y + size;
        if (lineIndex === 0) {
          this.fill(COLORS.brandSoft);
          this.doc.circle(this.mx + 8.5, baseline - 3.2, 7.4, "F");
          this.setFont("bold", 7.6, COLORS.brand);
          this.doc.text(String(index + 1), this.mx + 8.5, baseline, { align: "center" });
        }
        this.setFont("normal", size, COLORS.slate);
        this.doc.text(line, textX, baseline);
        this.y += lineHeight;
      });
      this.y += 6.5;
    });
    this.y += 2;
  }

  featureCards(features: FeatureItem[]) {
    const pad = 14;
    features.forEach((feature) => {
      const pillText = pdfText(feature.priority).toUpperCase();
      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(7.2);
      const pillW = this.doc.getTextWidth(pillText) + 17;
      const titleWidth = this.cw - pad * 2 - pillW - 18;
      const titleLines = this.wrap(feature.title, Math.max(titleWidth, 120), 10.4, "bold");
      const descLines = this.wrap(feature.description, this.cw - pad * 2 - 4, 9.3, "normal");
      const titleLH = 14;
      const descLH = 13.6;
      const cardH = pad + titleLines.length * titleLH + 5 + descLines.length * descLH + pad - 2;

      const maxCardHeight = this.bottomLimit - 66 - 8;
      if (cardH > maxCardHeight) {
        this.paragraph(feature.title, { style: "bold", color: COLORS.ink, gapAfter: 2 });
        this.paragraph(feature.description, { size: 9.3, color: COLORS.slate, lineHeight: 13.6, gapAfter: 9 });
        return;
      }

      this.ensureSpace(cardH + 9);
      this.fill(COLORS.surface);
      this.doc.roundedRect(this.mx, this.y, this.cw, cardH, 8, 8, "F");
      this.stroke(COLORS.line);
      this.doc.setLineWidth(0.7);
      this.doc.roundedRect(this.mx, this.y, this.cw, cardH, 8, 8, "S");
      this.fill(COLORS.brand);
      this.doc.roundedRect(this.mx, this.y + 1, 3.4, cardH - 2, 1.7, 1.7, "F");

      const colors = priorityColors(feature.priority);
      this.fill(colors.bg);
      this.doc.roundedRect(this.mx + this.cw - pad - pillW, this.y + pad - 2, pillW, 15, 7.5, 7.5, "F");
      this.setFont("bold", 6.9, colors.fg);
      this.doc.text(pillText, this.mx + this.cw - pad - pillW / 2, this.y + pad + 8.1, {
        align: "center",
      });

      titleLines.forEach((line, i) => {
        this.setFont("bold", 10.4, COLORS.ink);
        this.doc.text(line, this.mx + pad + 3, this.y + pad + 9.7 + i * titleLH);
      });
      const descStart = this.y + pad + titleLines.length * titleLH + 9.7;
      descLines.forEach((line, i) => {
        this.setFont("normal", 9.3, COLORS.slate);
        this.doc.text(line, this.mx + pad + 3, descStart + i * descLH);
      });
      this.y += cardH + 9;
    });
    this.y += 2;
  }

  private drawTableHeader(y: number) {
    const leftW = 168;
    const h = 24;
    this.fill(COLORS.ink);
    this.doc.roundedRect(this.mx, y, this.cw, h, 5, 5, "F");
    this.setFont("bold", 7.3, COLORS.white);
    this.doc.text("TOOL / LAYER", this.mx + 12, y + 15.2);
    this.doc.text("WHY IT FITS THE BUILD", this.mx + leftW + 14, y + 15.2);
    return y + h;
  }

  techTable(items: TechItem[]) {
    const leftW = 168;
    const rightX = this.mx + leftW + 14;
    const rightW = this.cw - leftW - 28;
    const leftTextW = leftW - 24;

    this.ensureSpace(24 + 44);
    this.y = this.drawTableHeader(this.y);

    items.forEach((item, index) => {
      let nameLines = this.wrap(item.name, leftTextW, 9.6, "bold");
      if (nameLines.length === 0) nameLines = ["-"];
      const reasonLines = this.wrap(item.reason, rightW, 9.1, "normal");
      const leftH = 15 + nameLines.length * 12.6 + 2 + 10.5;
      const rightH = 15 + reasonLines.length * 13.2;
      const rowH = Math.max(40, Math.max(leftH, rightH) + 11);

      if (this.y + rowH > this.bottomLimit) {
        this.newPage();
        this.y = this.drawTableHeader(this.y);
      }

      const top = this.y;
      if (index % 2 === 1) {
        this.fill(COLORS.surface);
        this.doc.rect(this.mx, top, this.cw, rowH, "F");
      }
      // Vertical column separator
      this.stroke(COLORS.line);
      this.doc.setLineWidth(0.6);
      this.doc.line(this.mx + leftW, top, this.mx + leftW, top + rowH);
      this.doc.line(this.mx, top + rowH, this.mx + this.cw, top + rowH);

      nameLines.forEach((line, i) => {
        this.setFont("bold", 9.6, COLORS.ink);
        this.doc.text(line, this.mx + 12, top + 17 + i * 12.6);
      });
      this.setFont("bold", 7.4, COLORS.brand);
      this.doc.text(
        pdfText(item.category).toUpperCase(),
        this.mx + 12,
        top + 17 + nameLines.length * 12.6 + 3,
      );

      reasonLines.forEach((line, i) => {
        this.setFont("normal", 9.1, COLORS.slate);
        this.doc.text(line, rightX, top + 17 + i * 13.2);
      });
      this.y = top + rowH;
    });
    this.y += 8;
  }

  planCards(phases: PlanPhase[]) {
    const pad = 14;
    phases.forEach((phase) => {
      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(7.2);
      const pillText = pdfText(phase.timeline).toUpperCase();
      const pillW = Math.max(64, this.doc.getTextWidth(pillText) + 18);
      const titleWidth = this.cw - pad * 2 - 10 - pillW - 16;
      const titleLines = this.wrap(phase.phase, Math.max(titleWidth, 130), 10.4, "bold");
      const taskWidth = this.cw - pad * 2 - 8;
      const taskLines = this.wrap(phase.tasks, taskWidth, 9.4, "normal");
      const deliverableLines = this.wrap(phase.deliverable, taskWidth, 8.9, "italic");
      const titleLH = 14;
      const taskLH = 13.8;
      const delivLH = 12.8;
      const cardH =
        pad +
        titleLines.length * titleLH +
        7 +
        taskLines.length * taskLH +
        11 +
        11 +
        deliverableLines.length * delivLH +
        pad -
        2;

      const maxCardHeight = this.bottomLimit - 66 - 10;
      if (cardH > maxCardHeight) {
        this.paragraph(phase.phase, { style: "bold", color: COLORS.ink, gapAfter: 2 });
        this.paragraph(`${phase.timeline} - ${phase.tasks}`, { size: 9.4, lineHeight: 13.8, gapAfter: 3 });
        this.paragraph(`Deliverable: ${phase.deliverable}`, { size: 8.9, style: "italic", gapAfter: 10 });
        return;
      }

      this.ensureSpace(cardH + 10);
      const top = this.y;
      this.fill(COLORS.surface);
      this.doc.roundedRect(this.mx, top, this.cw, cardH, 8, 8, "F");
      this.stroke(COLORS.line);
      this.doc.setLineWidth(0.7);
      this.doc.roundedRect(this.mx, top, this.cw, cardH, 8, 8, "S");
      this.fill(COLORS.brand);
      this.doc.roundedRect(this.mx, top + 1, 3.4, cardH - 2, 1.7, 1.7, "F");

      // Timeline pill
      const pillX = this.mx + this.cw - pad - pillW;
      this.fill(COLORS.brandSoft);
      this.doc.roundedRect(pillX, top + pad - 2, pillW, 15, 7.5, 7.5, "F");
      this.setFont("bold", 6.9, COLORS.brand);
      this.doc.text(pillText, pillX + pillW / 2, top + pad + 8.1, { align: "center" });

      titleLines.forEach((line, i) => {
        this.setFont("bold", 10.4, COLORS.ink);
        this.doc.text(line, this.mx + pad + 4, top + pad + 9.7 + i * titleLH);
      });

      let cursor = top + pad + titleLines.length * titleLH + 7;
      taskLines.forEach((line, i) => {
        this.setFont("normal", 9.4, COLORS.slate);
        this.doc.text(line, this.mx + pad + 4, cursor + 9.4 + i * taskLH);
      });
      cursor += taskLines.length * taskLH + 11;

      this.setFont("bold", 7.2, COLORS.brand);
      this.doc.text("DELIVERABLE", this.mx + pad + 4, cursor + 8);
      cursor += 11;
      deliverableLines.forEach((line, i) => {
        this.setFont("italic", 8.9, COLORS.inkSoft);
        this.doc.text(line, this.mx + pad + 4, cursor + 8.9 + i * delivLH);
      });

      this.y = top + cardH + 10;
    });
    this.y += 2;
  }

  closingNote() {
    this.y += 10;
    const pad = 16;
    const title = "You're ready to build.";
    const body =
      "This brief is yours to shape. Share it with your team, keep the scope tight, and rehearse the moment that makes your demo unforgettable.";
    const bodyLines = this.wrap(body, this.cw - pad * 2 - 12, 9.2, "normal");
    const boxH = pad + 13 + 7 + bodyLines.length * 13.6 + pad - 4;
    this.ensureSpace(boxH + 6);
    const top = this.y;
    this.fill(COLORS.ink);
    this.doc.roundedRect(this.mx, top, this.cw, boxH, 10, 10, "F");
    this.fill(COLORS.lime);
    this.doc.roundedRect(this.mx + pad, top + pad - 2, 3.5, boxH - pad * 2 + 4, 1.7, 1.7, "F");
    this.setFont("bold", 11.5, COLORS.white);
    this.doc.text(title, this.mx + pad + 12, top + pad + 8);
    bodyLines.forEach((line, i) => {
      this.setFont("normal", 9.2, [203, 208, 226]);
      this.doc.text(line, this.mx + pad + 12, top + pad + 21 + i * 13.6);
    });
    this.y = top + boxH;
  }

  drawFooters() {
    const total = this.doc.getNumberOfPages();
    const fullLeft = pdfText(`HackBrief AI  -  ${this.brief.title}`);
    // Keep the footer left label clear of the page counter on the right.
    const leftText = fullLeft.length > 58 ? `${fullLeft.slice(0, 55).trimEnd()}...` : fullLeft;
    for (let page = 1; page <= total; page += 1) {
      this.doc.setPage(page);
      this.stroke(COLORS.line);
      this.doc.setLineWidth(0.6);
      this.doc.line(this.mx, this.footerY, this.pageWidth - this.mx, this.footerY);
      this.setFont("normal", 7.6, COLORS.muted);
      this.doc.text(leftText, this.mx, this.footerY + 15);
      this.setFont("bold", 7.6, COLORS.slate);
      this.doc.text(`Page ${page} of ${total}`, this.pageWidth - this.mx, this.footerY + 15, {
        align: "right",
      });
    }
  }

  render(): jsPDF {
    this.drawCover();
    this.sectionHeading(1, "Problem Statement");
    this.paragraph(this.brief.problemStatement);

    this.sectionHeading(2, "Proposed Solution");
    this.paragraph(this.brief.proposedSolution);

    this.sectionHeading(3, "Objectives");
    this.numberedList(this.brief.objectives);

    this.sectionHeading(4, "Target Audience");
    this.paragraph(this.brief.targetAudience);

    this.sectionHeading(5, "Features & Functionalities");
    this.featureCards(this.brief.features);

    this.sectionHeading(6, "Technology Stack");
    this.techTable(this.brief.techStack);

    this.sectionHeading(7, "Implementation Plan");
    this.planCards(this.brief.implementationPlan);

    this.sectionHeading(8, "Expected Outcomes");
    this.numberedList(this.brief.expectedOutcomes);

    this.closingNote();
    this.drawFooters();
    return this.doc;
  }
}

export interface PdfExportResult {
  fileName: string;
  pages: number;
}

export function downloadBriefPdf(brief: Brief): PdfExportResult {
  const writer = new BriefPdfWriter(brief);
  const doc = writer.render();
  const fileName = `${slugify(brief.title)}-hackathon-brief.pdf`;
  doc.save(fileName);
  return { fileName, pages: doc.getNumberOfPages() };
}
