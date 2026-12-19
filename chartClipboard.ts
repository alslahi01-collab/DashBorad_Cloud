import { formatWesternNumber, formatWesternPercent } from '../i18n/translations';
import type { ChartDatum, ChartType, Language } from '../types/dashboard';

export interface CopyChartReportOptions {
  title: string;
  subtitle?: string;
  chartType: ChartType;
  data: Array<ChartDatum & { displayLabel: string }>;
  lang: Language;
  colLabel: string;
  colCount: string;
  colPercent: string;
  totalLabel: string;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function renderChartAndTableToCanvas(opts: CopyChartReportOptions): HTMLCanvasElement {
  const { title, subtitle, chartType, data, colLabel, colCount, colPercent, totalLabel } = opts;
  const totalCount = data.reduce((s, d) => s + d.count, 0);
  const maxCount = data.reduce((m, d) => Math.max(m, d.count), 0) || 1;

  const width = 920;
  const padX = 32;
  const headerH = subtitle ? 76 : 58;
  const chartAreaH = chartType === 'bar' ? Math.max(250, Math.min(460, data.length * 34 + 30)) : 290;
  const rowH = 28;
  const tableHeaderH = 32;
  const tableRowsCount = data.length > 0 ? data.length + 1 : 0; // +1 for Total row
  const tableH = tableRowsCount > 0 ? tableHeaderH + tableRowsCount * rowH + 28 : 0;
  const height = headerH + chartAreaH + tableH + 32;

  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  // Card background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Top DRC burgundy bar
  ctx.fillStyle = '#7D1828';
  ctx.fillRect(0, 0, width, 6);

  // Title & subtitle
  ctx.fillStyle = '#25252A';
  ctx.font = '700 18px "Plus Jakarta Sans", "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, padX, 34);

  if (subtitle) {
    ctx.fillStyle = '#5D5A60';
    ctx.font = '500 12px "Plus Jakarta Sans", "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.fillText(subtitle, padX, 55);
  }

  ctx.fillStyle = '#7D1828';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${totalLabel}: ${formatWesternNumber(totalCount)}`, width - padX, 34);

  // Divider
  ctx.strokeStyle = '#E5D8DC';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, headerH - 8);
  ctx.lineTo(width - padX, headerH - 8);
  ctx.stroke();

  // Visualization Area
  const chartTop = headerH + 10;
  const chartW = width - padX * 2;
  const chartH = chartAreaH - 20;

  if (data.length === 0 || totalCount === 0) {
    ctx.fillStyle = '#5D5A60';
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No data', width / 2, chartTop + chartH / 2);
  } else if (chartType === 'bar') {
    const step = Math.min(34, chartH / data.length);
    const labelColW = 240;
    const valColW = 120;
    const barTrackW = Math.max(120, chartW - labelColW - valColW - 20);
    data.forEach((d, idx) => {
      const y = chartTop + idx * step + 4;
      ctx.fillStyle = '#25252A';
      ctx.font = '600 12px "Plus Jakarta Sans", "IBM Plex Sans Arabic", system-ui, sans-serif';
      ctx.textAlign = 'left';
      const lbl = d.displayLabel.length > 30 ? `${d.displayLabel.slice(0, 29)}…` : d.displayLabel;
      ctx.fillText(lbl, padX, y + 14);

      const trackX = padX + labelColW;
      ctx.fillStyle = '#F3F4F6';
      drawRoundedRect(ctx, trackX, y + 4, barTrackW, 12, 6);
      ctx.fill();

      const fillW = Math.max(4, (d.count / maxCount) * barTrackW);
      ctx.fillStyle = d.color || '#7D1828';
      drawRoundedRect(ctx, trackX, y + 4, fillW, 12, 6);
      ctx.fill();

      ctx.fillStyle = '#25252A';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `${formatWesternNumber(d.count)} (${formatWesternPercent(d.percent)})`,
        width - padX,
        y + 14,
      );
    });
  } else if (chartType === 'column') {
    const plotL = padX + 44;
    const plotR = width - padX - 10;
    const plotT = chartTop + 26;
    const plotB = chartTop + chartH - 42;
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;

    [0, 0.25, 0.5, 0.75, 1].forEach((ratio) => {
      const y = plotT + plotH * (1 - ratio);
      ctx.strokeStyle = '#E5D8DC';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotL, y);
      ctx.lineTo(plotR, y);
      ctx.stroke();

      ctx.fillStyle = '#5D5A60';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(formatWesternNumber(Math.round(maxCount * ratio)), plotL - 8, y + 4);
    });

    const slotW = plotW / data.length;
    const barW = Math.min(64, Math.max(16, slotW * 0.58));

    data.forEach((d, idx) => {
      const bh = Math.max(4, (d.count / maxCount) * plotH);
      const x = plotL + idx * slotW + (slotW - barW) / 2;
      const y = plotB - bh;

      ctx.fillStyle = d.color || '#7D1828';
      drawRoundedRect(ctx, x, y, barW, bh, 5);
      ctx.fill();

      if (data.length <= 10) {
        ctx.fillStyle = '#25252A';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${formatWesternNumber(d.count)} (${formatWesternPercent(d.percent)})`, x + barW / 2, y - 6);
      }

      ctx.fillStyle = '#25252A';
      ctx.font = '600 11px "Plus Jakarta Sans", "IBM Plex Sans Arabic", system-ui, sans-serif';
      ctx.textAlign = 'center';
      const lbl = d.displayLabel.length > 16 ? `${d.displayLabel.slice(0, 15)}…` : d.displayLabel;
      ctx.fillText(lbl, x + barW / 2, plotB + 18);
    });
  } else if (chartType === 'line') {
    const plotL = padX + 44;
    const plotR = width - padX - 14;
    const plotT = chartTop + 22;
    const plotB = chartTop + chartH - 36;
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;

    [0, 0.5, 1].forEach((ratio) => {
      const y = plotT + plotH * (1 - ratio);
      ctx.strokeStyle = '#E5D8DC';
      ctx.beginPath();
      ctx.moveTo(plotL, y);
      ctx.lineTo(plotR, y);
      ctx.stroke();

      ctx.fillStyle = '#5D5A60';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(formatWesternNumber(Math.round(maxCount * ratio)), plotL - 8, y + 4);
    });

    const pts = data.map((d, idx) => ({
      x: data.length === 1 ? plotL + plotW / 2 : plotL + (idx / (data.length - 1)) * plotW,
      y: plotT + plotH - (d.count / maxCount) * plotH,
      d,
    }));

    if (pts.length > 1) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, plotB);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, plotB);
      ctx.closePath();
      ctx.fillStyle = 'rgba(125, 24, 40, 0.14)';
      ctx.fill();

      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = '#7D1828';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const step = Math.max(1, Math.ceil(pts.length / 8));
    pts.forEach((p, idx) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#7D1828';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (pts.length <= 12) {
        ctx.fillStyle = '#25252A';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(formatWesternNumber(p.d.count), p.x, p.y - 10);
      }

      if (idx % step === 0 || idx === pts.length - 1) {
        ctx.fillStyle = '#5D5A60';
        ctx.font = '500 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.d.displayLabel, p.x, plotB + 18);
      }
    });
  } else {
    // Donut
    const cx = padX + 140;
    const cy = chartTop + chartH / 2;
    const outerR = 88;
    const innerR = 52;
    let startAngle = -Math.PI / 2;

    data.forEach((d) => {
      const slice = totalCount > 0 ? (d.count / totalCount) * Math.PI * 2 : 0;
      if (slice <= 0) return;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, startAngle, startAngle + slice);
      ctx.arc(cx, cy, innerR, startAngle + slice, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = d.color || '#7D1828';
      ctx.fill();
      startAngle += slice;
    });

    ctx.fillStyle = '#5D5A60';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(totalLabel, cx, cy - 6);
    ctx.fillStyle = '#25252A';
    ctx.font = '800 18px "JetBrains Mono", monospace';
    ctx.fillText(formatWesternNumber(totalCount), cx, cy + 16);

    const legX = padX + 280;
    const legStep = Math.min(28, chartH / Math.max(1, data.length));
    const legTop = chartTop + Math.max(10, (chartH - data.length * legStep) / 2);
    data.forEach((d, idx) => {
      const ly = legTop + idx * legStep;
      ctx.beginPath();
      ctx.arc(legX, ly + 8, 5, 0, Math.PI * 2);
      ctx.fillStyle = d.color || '#7D1828';
      ctx.fill();

      ctx.fillStyle = '#25252A';
      ctx.font = '600 12px "Plus Jakarta Sans", "IBM Plex Sans Arabic", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(d.displayLabel, legX + 14, ly + 12);

      ctx.fillStyle = '#25252A';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `${formatWesternNumber(d.count)} · ${formatWesternPercent(d.percent)}`,
        width - padX,
        ly + 12,
      );
    });
  }

  // Statistics Table directly below visualization
  if (tableRowsCount > 0) {
    const tTop = headerH + chartAreaH + 10;
    const col1X = padX + 12;
    const col2X = width - padX - 130;
    const col3X = width - padX - 12;

    // Header bar
    ctx.fillStyle = '#E5D8DC';
    drawRoundedRect(ctx, padX, tTop, chartW, tableHeaderH, 6);
    ctx.fill();

    ctx.fillStyle = '#7D1828';
    ctx.font = '700 12px "Plus Jakarta Sans", "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(colLabel, col1X, tTop + 20);
    ctx.textAlign = 'right';
    ctx.fillText(colCount, col2X, tTop + 20);
    ctx.fillText(colPercent, col3X, tTop + 20);

    data.forEach((d, idx) => {
      const ry = tTop + tableHeaderH + idx * rowH;
      if (idx % 2 === 1) {
        ctx.fillStyle = '#F9FAFB';
        ctx.fillRect(padX, ry, chartW, rowH);
      }

      ctx.beginPath();
      ctx.arc(col1X + 4, ry + 14, 4, 0, Math.PI * 2);
      ctx.fillStyle = d.color || '#7D1828';
      ctx.fill();

      ctx.fillStyle = '#25252A';
      ctx.font = '500 12px "Plus Jakarta Sans", "IBM Plex Sans Arabic", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(d.displayLabel, col1X + 16, ry + 18);

      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(formatWesternNumber(d.count), col2X, ry + 18);
      ctx.fillStyle = '#5D5A60';
      ctx.fillText(formatWesternPercent(d.percent), col3X, ry + 18);
    });

    // Total Row
    const totY = tTop + tableHeaderH + data.length * rowH;
    ctx.fillStyle = '#F3F4F6';
    drawRoundedRect(ctx, padX, totY, chartW, rowH, 6);
    ctx.fill();

    ctx.fillStyle = '#25252A';
    ctx.font = '700 12px "Plus Jakarta Sans", "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(totalLabel, col1X, totY + 18);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(formatWesternNumber(totalCount), col2X, totY + 18);
    ctx.fillText(totalCount > 0 ? '100.0%' : '0.0%', col3X, totY + 18);
  }

  return canvas;
}

export async function copyChartReportToClipboard(opts: CopyChartReportOptions): Promise<boolean> {
  const totalCount = opts.data.reduce((s, d) => s + d.count, 0);

  // 1. Plain-text TSV (ideal for Excel direct paste)
  const tsvLines = [
    opts.title,
    `${opts.colLabel}\t${opts.colCount}\t${opts.colPercent}`,
    ...opts.data.map(
      (d) =>
        `${d.displayLabel}\t${formatWesternNumber(d.count)}\t${formatWesternPercent(d.percent)}`,
    ),
    `${opts.totalLabel}\t${formatWesternNumber(totalCount)}\t${totalCount > 0 ? '100.0%' : '0.0%'}`,
  ];
  const plainText = tsvLines.join('\n');

  // 2. Render PNG snapshot
  const canvas = renderChartAndTableToCanvas(opts);
  const dataUrl = canvas.toDataURL('image/png');
  const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));

  // 3. Rich HTML snippet (embeds crisp PNG image + editable Word/Excel HTML table)
  const htmlContent = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #25252A;">
      <h3 style="margin:0 0 6px; color:#7D1828;">${escapeHtml(opts.title)}</h3>
      ${opts.subtitle ? `<p style="margin:0 0 10px; font-size:12px; color:#5D5A60;">${escapeHtml(opts.subtitle)}</p>` : ''}
      <div style="margin-bottom:12px;">
        <img src="${dataUrl}" alt="${escapeHtml(opts.title)}" style="max-width:100%; border:1px solid #E5D8DC; border-radius:8px;" />
      </div>
      <table style="border-collapse:collapse; width:100%; font-size:12px; border:1px solid #D7B2B9;">
        <thead>
          <tr style="background:#7D1828; color:#FFFFFF;">
            <th style="padding:6px 10px; text-align:left; border:1px solid #D7B2B9;">${escapeHtml(opts.colLabel)}</th>
            <th style="padding:6px 10px; text-align:right; border:1px solid #D7B2B9;">${escapeHtml(opts.colCount)}</th>
            <th style="padding:6px 10px; text-align:right; border:1px solid #D7B2B9;">${escapeHtml(opts.colPercent)}</th>
          </tr>
        </thead>
        <tbody>
          ${opts.data
            .map(
              (d) => `
            <tr>
              <td style="padding:5px 10px; border:1px solid #E5D8DC;">${escapeHtml(d.displayLabel)}</td>
              <td style="padding:5px 10px; text-align:right; border:1px solid #E5D8DC;">${formatWesternNumber(d.count)}</td>
              <td style="padding:5px 10px; text-align:right; border:1px solid #E5D8DC;">${formatWesternPercent(d.percent)}</td>
            </tr>`,
            )
            .join('')}
          <tr style="background:#F3F4F6; font-weight:bold;">
            <td style="padding:6px 10px; border:1px solid #D7B2B9;">${escapeHtml(opts.totalLabel)}</td>
            <td style="padding:6px 10px; text-align:right; border:1px solid #D7B2B9;">${formatWesternNumber(totalCount)}</td>
            <td style="padding:6px 10px; text-align:right; border:1px solid #D7B2B9;">${totalCount > 0 ? '100.0%' : '0.0%'}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `.trim();

  // Write multi-format ClipboardItem (image/png + text/html + text/plain)
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      const items: Record<string, Blob> = {
        'text/html': new Blob([htmlContent], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
      };
      if (pngBlob) {
        items['image/png'] = pngBlob;
      }
      await navigator.clipboard.write([new ClipboardItem(items)]);
      return true;
    } catch {
      // Fallback below if PNG+HTML multi-type blocked
    }
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(plainText);
    return true;
  }

  return false;
}
