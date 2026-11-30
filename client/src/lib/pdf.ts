/**
 * Builds the downloadable PDF report from a saved result.
 * Ported from the prototype; loaded on demand so jsPDF isn't in the main bundle.
 */
import { jsPDF } from 'jspdf';
import type { AiReport, Result } from '../api/types';

type RGB = [number, number, number];

// Standard PDF fonts can't draw some symbols (₹, arrows, superscripts), so swap them for safe text.
const clean = (t: unknown) =>
  String(t)
    .replace(/₹\s*/g, 'Rs. ')
    .replace(/→/g, '>')
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/×/g, 'x')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (d) => '0123456789'['⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)] ?? '');

export async function generatePdf(result: Result, ai: AiReport | null = null): Promise<void> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const text = (t: string | string[], x: number, y: number, opts?: Parameters<jsPDF['text']>[3]) =>
    doc.text(Array.isArray(t) ? t.map(clean) : clean(t), x, y, opts);
  const split = (t: string, w: number): string[] => doc.splitTextToSize(clean(t), w);
  const width = (t: string) => doc.getTextWidth(clean(t));

  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 40;
  const W = pageW - marginX * 2;
  const BOTTOM = 790;
  let y = 0;

  const TEAL: RGB = [14, 110, 93], TEAL_DK: RGB = [10, 78, 66], TEAL_SOFT: RGB = [225, 238, 233];
  const INK: RGB = [28, 38, 34], MUTED: RGB = [96, 108, 100], LINE: RGB = [222, 226, 218];
  const PALETTE: RGB[] = [[14, 110, 93], [37, 99, 235], [217, 119, 6], [219, 39, 119], [124, 58, 237], [8, 145, 178], [220, 38, 38], [101, 163, 13], [234, 88, 12], [79, 70, 229]];
  const P = (i: number): RGB => PALETTE[i % PALETTE.length]!;
  const soft = (c: RGB): RGB => c.map((v) => Math.round(v + (255 - v) * 0.88)) as RGB;

  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
  const stroke = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
  const ink = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
  const font = (style: 'normal' | 'bold' | 'italic', size: number) => {
    doc.setFont('helvetica', style);
    doc.setFontSize(size);
  };
  const ensure = (h: number) => {
    if (y + h > BOTTOM) {
      doc.addPage();
      y = 44;
    }
  };
  const rating = (v: number) => (v >= 80 ? 'Excellent' : v >= 65 ? 'Strong' : v >= 50 ? 'Good' : 'Developing');

  function sectionTitle(title: string, sub: string | null, color: RGB) {
    ensure(46);
    fill(color);
    doc.roundedRect(marginX, y, 5, sub ? 30 : 20, 2.5, 2.5, 'F');
    font('bold', 17); ink(INK); text(title, marginX + 16, y + 14);
    if (sub) { font('normal', 10); ink(MUTED); text(sub, marginX + 16, y + 28); }
    y += sub ? 46 : 34;
  }

  // ---------- Banner ----------
  fill(TEAL); doc.rect(0, 0, pageW, 150, 'F');
  fill(TEAL_DK); doc.circle(pageW - 40, 20, 90, 'F');
  fill([63, 203, 160]); doc.circle(pageW - 30, 150, 38, 'F');
  fill([255, 255, 255]); doc.circle(marginX + 14, 42, 14, 'F');
  fill(TEAL); doc.circle(marginX + 14, 42, 9, 'F');
  fill([255, 255, 255]); doc.circle(marginX + 14, 42, 3.5, 'F');
  font('bold', 13); ink([255, 255, 255]); text('CAREER MATRIX', marginX + 38, 47);
  font('bold', 28); text('Career Assessment Report', marginX, 92);
  font('normal', 13); ink([207, 236, 226]); text('Prepared for', marginX, 117);
  const pfW = width('Prepared for');
  font('bold', 16); ink([255, 255, 255]); text(result.student.name, marginX + pfW + 8, 117);
  y = 168;

  // ---------- Student info ----------
  const s = result.student;
  const info: [string, string][] = [
    ['Age', s.age ? String(s.age) : '-'],
    ['Gender', s.gender || '-'],
    ['Class', s.studentClass ? String(s.studentClass) : '-'],
    ['School', s.school || '-'],
    ['Date', new Date(result.submittedAt).toLocaleDateString()],
  ];
  fill(TEAL_SOFT); doc.roundedRect(marginX, y, W, 44, 10, 10, 'F');
  const fr = [0.12, 0.15, 0.12, 0.38, 0.23];
  let ix = marginX;
  info.forEach(([k, v], i) => {
    const cw = W * fr[i]!, x = ix + 14;
    font('bold', 8); ink(TEAL); text(k.toUpperCase(), x, y + 17);
    font('bold', 10.5); ink(INK);
    let t = clean(v);
    while (t.length > 1 && doc.getTextWidth(t) > cw - 18) t = t.slice(0, -1);
    if (t !== clean(v)) t = t.trim() + '...';
    doc.text(t, x, y + 32);
    ix += cw;
  });
  y += 62;

  // ---------- Intro ----------
  const introLines = split('This report shows what you are naturally good at and which careers suit you best. Bigger bars mean stronger skills. Use it as a guide to start conversations with your parents and teachers, not as a final decision.', W - 28);
  const introH = 26 + introLines.length * 13;
  fill([255, 246, 219]); doc.roundedRect(marginX, y, W, introH, 10, 10, 'F');
  fill([245, 158, 11]); doc.roundedRect(marginX, y, 5, introH, 2.5, 2.5, 'F');
  font('bold', 10.5); ink([146, 84, 0]); text('How to read this report', marginX + 16, y + 17);
  font('normal', 10); ink([90, 70, 20]);
  introLines.forEach((l, i) => text(l, marginX + 16, y + 32 + i * 13));
  y += introH + 24;

  // ---------- Summary ----------
  sectionTitle('Your overall summary', 'The big picture at a glance', TEAL);
  const cardH = 112, gap = 12, c1w = 150, c2w = (W - c1w - gap * 2) / 2;
  fill(TEAL_SOFT); doc.roundedRect(marginX, y, c1w, cardH, 12, 12, 'F');
  const cx = marginX + c1w / 2, cy = y + 50;
  fill([255, 255, 255]); doc.circle(cx, cy, 36, 'F');
  stroke(TEAL); doc.setLineWidth(6); doc.circle(cx, cy, 33, 'S');
  font('bold', 26); ink(TEAL_DK); text(String(result.overall), cx, cy + 5, { align: 'center' });
  font('normal', 9); ink(MUTED); text('out of 100', cx, cy + 19, { align: 'center' });
  font('bold', 9); ink(TEAL); text('OVERALL SCORE', cx, y + cardH - 10, { align: 'center' });
  doc.setLineWidth(1);

  const px = marginX + c1w + gap;
  fill(soft(P(4))); doc.roundedRect(px, y, c2w, cardH, 12, 12, 'F');
  fill(P(4)); doc.roundedRect(px + 14, y + 14, 64, 16, 8, 8, 'F');
  font('bold', 8); ink([255, 255, 255]); text('PERSONALITY', px + 46, y + 25, { align: 'center' });
  font('bold', 14); ink(INK);
  split(result.personalityType, c2w - 28).slice(0, 3).forEach((l, i) => text(l, px + 14, y + 50 + i * 17));

  const sx = px + c2w + gap;
  fill(soft(P(2))); doc.roundedRect(sx, y, c2w, cardH, 12, 12, 'F');
  fill(P(2)); doc.roundedRect(sx + 14, y + 14, 98, 16, 8, 8, 'F');
  font('bold', 8); ink([255, 255, 255]); text('BEST STREAM FOR YOU', sx + 63, y + 25, { align: 'center' });
  font('bold', 14); ink(INK);
  split(result.stream.label, c2w - 28).slice(0, 2).forEach((l, i) => text(l, sx + 14, y + 50 + i * 17));
  y += cardH + 14;

  font('normal', 10);
  const reasonLines = split('Why this stream? ' + result.stream.reason, W - 28);
  const rh = 18 + reasonLines.length * 13;
  ensure(rh);
  stroke(LINE); fill([255, 255, 255]); doc.roundedRect(marginX, y, W, rh, 10, 10, 'FD');
  ink(MUTED);
  reasonLines.forEach((l, i) => text(l, marginX + 14, y + 17 + i * 13));
  y += rh + 28;

  // ---------- Strengths ----------
  ensure(46 + 20 + result.scores.length * 26);
  sectionTitle('Your strengths', 'Each bar shows how strong you are in that area', P(1));
  const legend: [string, string][] = [['80+', 'Excellent'], ['65-79', 'Strong'], ['50-64', 'Good'], ['Below 50', 'Developing']];
  let lx = marginX;
  legend.forEach(([range, label], i) => {
    fill(P(i)); doc.circle(lx + 4, y + 3, 3.5, 'F');
    font('normal', 8.5); ink(MUTED);
    const t = `${range} = ${label}`;
    text(t, lx + 12, y + 6);
    lx += width(t) + 30;
  });
  y += 20;

  const labelW = 130, barX = marginX + labelW, barW = W - labelW - 92;
  [...result.scores].sort((a, b) => b.score - a.score).forEach(({ label, score: v }) => {
    ensure(26);
    const col = v >= 80 ? P(0) : v >= 65 ? P(1) : v >= 50 ? P(2) : P(3);
    font('bold', 10); ink(INK); text(label, marginX, y + 10);
    fill([236, 239, 233]); doc.roundedRect(barX, y + 1, barW, 12, 6, 6, 'F');
    fill(col); doc.roundedRect(barX, y + 1, Math.max(12, (barW * v) / 100), 12, 6, 6, 'F');
    font('bold', 10); ink(INK); text(String(v), barX + barW + 10, y + 10);
    font('bold', 8); ink(col); text(rating(v).toUpperCase(), barX + barW + 32, y + 10);
    y += 26;
  });
  y += 14;

  // ---------- Careers ----------
  ensure(120);
  sectionTitle(`Your top ${result.careers.length} careers`, 'Ranked by how well they match you. Number 1 is your best fit.', P(3));

  const PILL_H = 15, PILL_GAP = 4;
  function pillsLayout(items: string[], maxW: number) {
    font('bold', 8.5);
    const rows: { t: string; w: number; x: number }[][] = [[]];
    let rx = 0;
    for (const t of items) {
      const w = width(t) + 14;
      const row = rows[rows.length - 1]!;
      if (rx + w > maxW && row.length) { rows.push([]); rx = 0; }
      rows[rows.length - 1]!.push({ t, w, x: rx });
      rx += w + PILL_GAP;
    }
    return rows;
  }

  result.careers.forEach((c, i) => {
    const col = P(i);
    const pad = 16, inner = W - pad * 2;
    font('italic', 10);
    const whyLines = split(c.why, inner);
    const skillRows = pillsLayout(c.skills, inner);
    const courseRows = pillsLayout(c.courses, inner);
    const colL = inner * 0.56, colR = inner * 0.4;
    font('normal', 9.5);
    const fsLines = split(c.futureScope, colL);
    font('bold', 10.5);
    const salLines = split(c.salary, colR);
    font('normal', 9.5);
    const grLines = split(c.growth, inner);
    const rowH = Math.max(fsLines.length * 12.6, salLines.length * 13.5);

    const h = 62 + whyLines.length * 12.5 + 7
      + (11 + skillRows.length * (PILL_H + PILL_GAP))
      + (11 + courseRows.length * (PILL_H + PILL_GAP))
      + (11 + rowH + 5)
      + (11 + grLines.length * 12.6) + 10;

    ensure(h + 10);
    stroke(LINE); fill([255, 255, 255]); doc.roundedRect(marginX, y, W, h, 12, 12, 'FD');
    fill(soft(col)); doc.roundedRect(marginX, y, W, 46, 12, 12, 'F');
    doc.rect(marginX, y + 26, W, 20, 'F');
    fill(col); doc.roundedRect(marginX, y, 6, h, 3, 3, 'F');

    fill(col); doc.circle(marginX + pad + 14, y + 23, 13, 'F');
    font('bold', 13); ink([255, 255, 255]); text(String(i + 1), marginX + pad + 14, y + 27.5, { align: 'center' });
    font('bold', 14); ink(INK); text(c.name, marginX + pad + 36, y + 20);
    const mbX = marginX + pad + 36, mbW = W - pad * 2 - 36 - 62;
    fill([255, 255, 255]); doc.roundedRect(mbX, y + 28, mbW, 8, 4, 4, 'F');
    fill(col); doc.roundedRect(mbX, y + 28, Math.max(8, (mbW * c.match) / 100), 8, 4, 4, 'F');
    font('bold', 16); ink(col); text(`${c.match}%`, marginX + W - pad, y + 24, { align: 'right' });
    font('bold', 7.5); ink(MUTED); text('MATCH', marginX + W - pad, y + 36, { align: 'right' });

    let cy2 = y + 62;
    const x0 = marginX + pad;
    const label = (t: string) => { font('bold', 8.5); ink(col); text(t.toUpperCase(), x0, cy2); cy2 += 11; };
    const para = (lines: string[], size = 9.5) => {
      font('normal', size); ink(INK);
      lines.forEach((l) => { text(l, x0, cy2); cy2 += size * 1.32; });
    };
    const pills = (rows: ReturnType<typeof pillsLayout>, pillCol: RGB, textCol: RGB) => {
      rows.forEach((r) => {
        r.forEach((p) => {
          fill(pillCol); doc.roundedRect(x0 + p.x, cy2 - 11, p.w, PILL_H, 8, 8, 'F');
          font('bold', 8.5); ink(textCol); text(p.t, x0 + p.x + 7, cy2);
        });
        cy2 += PILL_H + PILL_GAP;
      });
    };

    font('italic', 10); ink(MUTED);
    whyLines.forEach((l) => { text(l, x0, cy2); cy2 += 12.5; });
    cy2 += 7;

    label('Skills you will use');
    pills(skillRows, soft(col), col.map((v) => Math.round(v * 0.7)) as RGB);
    label('Courses to look at');
    pills(courseRows, [238, 240, 235], [60, 72, 64]);
    const rowTop = cy2;
    label('Future scope'); para(fsLines);
    const afterL = cy2;
    cy2 = rowTop;
    font('bold', 8.5); ink(col); text('AVERAGE SALARY', x0 + colL + inner * 0.04, cy2); cy2 += 11;
    font('bold', 10.5); ink(INK);
    salLines.forEach((l) => { text(l, x0 + colL + inner * 0.04, cy2); cy2 += 13.5; });
    cy2 = Math.max(afterL, cy2) + 5;
    label('Growth path'); para(grLines);

    y += h + 10;
  });

  // ---------- AI report (when one was generated) ----------
  if (ai) {
    const paragraph = (t: string, size = 10, color: RGB = INK, indent = 0, style: 'normal' | 'bold' | 'italic' = 'normal') => {
      font(style, size);
      for (const line of split(t, W - indent)) {
        ensure(size * 1.4);
        font(style, size); ink(color);
        text(line, marginX + indent, y + size);
        y += size * 1.4;
      }
    };
    const heading = (t: string) => {
      y += 8;
      ensure(30);
      font('bold', 11); ink(P(4)); text(t.toUpperCase(), marginX, y + 11);
      y += 20;
    };

    ensure(120);
    sectionTitle('Your AI career report', 'Written by AI from your scores. Use it as a starting point.', P(4));
    paragraph(ai.headline, 14, INK, 0, 'bold');
    y += 6;
    for (const p of ai.summary.split(/\n\s*\n/)) {
      paragraph(p, 10, MUTED);
      y += 6;
    }
    heading('Your strengths');
    for (const s of ai.strengths) {
      paragraph(s.title, 10.5, INK, 0, 'bold');
      paragraph(s.detail, 10, MUTED);
      y += 4;
    }
    heading('Room to grow');
    for (const g of ai.growthAreas) {
      paragraph(g.title, 10.5, INK, 0, 'bold');
      paragraph(g.detail, 10, MUTED);
      paragraph(`Try: ${g.tip}`, 10, P(4));
      y += 4;
    }
    heading('Your personality');
    paragraph(ai.personality, 10, MUTED);
    heading('About your stream');
    paragraph(ai.streamAdvice, 10, MUTED);
    heading('Your top careers');
    for (const c of ai.careers) {
      paragraph(c.name, 10.5, INK, 0, 'bold');
      paragraph(c.whyItFits, 10, MUTED);
      for (const s of c.firstSteps) paragraph(`•  ${s}`, 10, INK, 10);
      y += 4;
    }
    heading('Your plan');
    for (const r of ai.roadmap) {
      paragraph(r.period, 10.5, INK, 0, 'bold');
      for (const a of r.actions) paragraph(`•  ${a}`, 10, INK, 10);
      y += 4;
    }
    y += 4;
    paragraph(ai.encouragement, 10.5, INK, 0, 'italic');
    y += 18;
  }

  // ---------- Next steps ----------
  const steps = [
    'Read about your top 3 careers and note what excites you.',
    'Talk with your parents, teachers or a school counsellor about your results.',
    'Check which subjects and entrance exams each career needs.',
    'Try small activities (clubs, online courses, projects) in your favourite areas.',
  ];
  ensure(40 + steps.length * 24 + 16);
  sectionTitle('Your next steps', 'Simple things you can do this month', P(7));
  const nsH = steps.length * 24 + 16;
  fill(soft(P(7))); doc.roundedRect(marginX, y, W, nsH, 12, 12, 'F');
  steps.forEach((s2, i) => {
    const sy = y + 20 + i * 24;
    fill(P(7)); doc.circle(marginX + 22, sy - 3, 8, 'F');
    font('bold', 9); ink([255, 255, 255]); text(String(i + 1), marginX + 22, sy, { align: 'center' });
    font('normal', 10.5); ink(INK); text(s2, marginX + 40, sy);
  });

  // ---------- Footer on every page ----------
  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    stroke(LINE); doc.line(marginX, 808, pageW - marginX, 808);
    font('normal', 8.5); ink(MUTED);
    text('Career Matrix  |  Career Assessment Report', marginX, 824);
    text(`Page ${p} of ${total}`, pageW - marginX, 824, { align: 'right' });
  }

  const date = new Date(result.submittedAt).toISOString().slice(0, 10);
  doc.save(`${result.student.name.replace(/[^\w]+/g, '_')}_career_report_${date}.pdf`);
}
