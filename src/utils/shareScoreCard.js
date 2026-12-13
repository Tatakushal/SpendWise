/**
 * Pure HTML5 Canvas generator for a 1080x1080 Neo-Brutalist Fintech Pop
 * "My SpendWise Habit Score" shareable card.
 * Respects privacy: never prints exact currency amounts, only percentages & score!
 */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBrutalBox(ctx, x, y, w, h, r, fill, shadow = 10, border = 5) {
  if (shadow > 0) {
    ctx.fillStyle = '#111111';
    roundRect(ctx, x + shadow, y + shadow, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  if (border > 0) {
    ctx.lineWidth = border;
    ctx.strokeStyle = '#111111';
    ctx.stroke();
  }
}

export async function shareOrDownloadScoreCard({ scoreData, profileName = 'SpendWise Member' }) {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // 1. Warm Cream Canvas + Subtle Dot Grid
  ctx.fillStyle = '#FFFDF5';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#E6E0CE';
  for (let x = 28; x < size; x += 34) {
    for (let y = 28; y < size; y += 34) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Main Outer Card
  drawBrutalBox(ctx, 56, 56, size - 122, size - 122, 42, '#FFFFFF', 14, 6);

  // 3. Top Header Row: Brand Pill + Life Mode Badge
  drawBrutalBox(ctx, 108, 108, 355, 68, 20, '#FFD84D', 6, 4);
  ctx.fillStyle = '#111111';
  ctx.font = '800 26px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPENDWISE · HABIT CARD', 108 + 177.5, 108 + 35);

  const personaLabel = (scoreData?.benchmark?.persona?.label || 'Adaptive Mode').toUpperCase();
  drawBrutalBox(ctx, 486, 108, 470, 68, 20, '#D1FAE5', 6, 4);
  ctx.fillStyle = '#111111';
  ctx.font = '800 23px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText(personaLabel.slice(0, 24), 486 + 235, 108 + 35);

  // 4. Center Cobalt Score Showcase Card
  drawBrutalBox(ctx, 108, 214, 848, 420, 34, '#4F6BFF', 12, 6);

  // Dark pill label
  drawBrutalBox(ctx, 322, 254, 420, 52, 26, '#111111', 0, 0);
  ctx.fillStyle = '#FFD84D';
  ctx.font = '800 20px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText('INCOME-AGNOSTIC HABIT SCORE', 532, 281);

  // Giant Score Number
  const total = Math.round(Number(scoreData?.total) || 0);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 180px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText(`${total}`, 465, 432);
  ctx.fillStyle = '#FFD84D';
  ctx.font = '800 62px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.fillText('/100', 655, 464);

  // Progress Bar
  const barX = 172;
  const barY = 532;
  const barW = 720;
  const barH = 38;
  drawBrutalBox(ctx, barX, barY, barW, barH, 19, '#FFFFFF', 5, 4);
  const fillW = Math.max(24, Math.round(((barW - 10) * Math.min(100, Math.max(0, total))) / 100));
  ctx.fillStyle = '#00D67D';
  roundRect(ctx, barX + 5, barY + 5, fillW, barH - 10, 14);
  ctx.fill();

  // Grade Subtitle
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 24px "Inter", "Segoe UI", sans-serif';
  const gradeLabel = typeof scoreData?.grade === 'string'
    ? scoreData.grade
    : scoreData?.grade?.label || 'Building Momentum';
  ctx.fillText(`${profileName}  ·  ${gradeLabel}`, 532, 602);

  // 5. Bottom 3 Split Ratio Tiles (Privacy-Safe: % Only, Zero ₹ Amounts!)
  const targets = scoreData?.benchmark?.targets || { need: 50, want: 30, savings: 20 };
  const tiles = [
    { label: 'NEEDS TARGET', val: `${targets.need}%`, bg: '#D1FAE5' },
    { label: 'WANTS GUARD', val: `${targets.want}%`, bg: '#FFE5D9' },
    { label: 'SAVINGS GOAL', val: `${targets.savings}%`, bg: '#FFF3B0' },
  ];
  tiles.forEach((t, idx) => {
    const tx = 108 + idx * 292;
    const ty = 682;
    drawBrutalBox(ctx, tx, ty, 264, 156, 24, t.bg, 7, 4);
    ctx.fillStyle = '#444444';
    ctx.font = '800 18px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText(t.label, tx + 132, ty + 48);
    ctx.fillStyle = '#111111';
    ctx.font = '800 54px "Space Grotesk", "Segoe UI", sans-serif';
    ctx.fillText(t.val, tx + 132, ty + 106);
  });

  // 6. Footer Brand Bar
  ctx.fillStyle = '#555555';
  ctx.font = '700 22px "Inter", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Scored on habits, never income · Privacy-safe card', 112, 926);

  ctx.fillStyle = '#4F6BFF';
  ctx.font = '800 24px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('spend-wise-three-livid.vercel.app', 954, 926);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return 'error';

  const file = new File([blob], `spendwise-score-${total}.png`, { type: 'image/png' });
  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `My SpendWise Habit Score: ${total}/100`,
        text: `Scored ${total}/100 on SpendWise (${scoreData?.benchmark?.persona?.label || 'Adaptive Mode'}) — scored on habits, never income!`,
        files: [file],
      });
      return 'shared';
    } catch {
      // Fall back to direct PNG download if user cancels share sheet
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `spendwise-score-${total}.png`;
  a.click();
  URL.revokeObjectURL(url);
  return 'downloaded';
}
