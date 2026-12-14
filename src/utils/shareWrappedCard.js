/**
 * Generates a vibrant 1080x1350 Neo-Brutalist Fintech Pop "Monthly Money Wrapped" PNG
 * ready for 1-tap WhatsApp / Instagram Stories sharing or download.
 */
export async function shareOrDownloadWrappedCard({ state, scoreData, netWorthData, profileName = 'SpendWise User' }) {
  if (typeof document === 'undefined') return false;

  const sym = state?.settings?.currencySymbol || '₹';
  const txs = state?.transactions || [];
  const habits = state?.habits || [];
  const monthLabel = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  let income = 0;
  let needs = 0;
  let wants = 0;
  let saved = 0;
  const catTotals = {};

  txs.forEach((t) => {
    const amt = Math.max(0, Number(t.amount) || 0);
    if (t.bucket === 'income' || t.type === 'income') income += amt;
    else if (t.bucket === 'savings') saved += amt;
    else if (t.bucket === 'want') {
      wants += amt;
      const c = t.category || 'Wants';
      catTotals[c] = (catTotals[c] || 0) + amt;
    } else {
      needs += amt;
      const c = t.category || 'Essentials';
      catTotals[c] = (catTotals[c] || 0) + amt;
    }
  });

  const totalOut = needs + wants + saved;
  const savingsRate = income > 0 ? Math.max(0, Math.round(((income - needs - wants) / income) * 100)) : 0;
  const topCatEntry = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
  const topCategory = topCatEntry ? topCatEntry[0] : 'Clean Slate';
  const maxStreak = habits.reduce((m, h) => Math.max(m, Number(h.streak) || 0), 0);
  const score = Number(scoreData?.total) || 0;
  const grade = typeof scoreData?.grade === 'string' ? scoreData.grade : scoreData?.grade?.label || 'Rising Saver';
  const persona =
    score >= 85
      ? 'Mindful Master'
      : score >= 70
      ? 'Calm Compounder'
      : score >= 50
      ? 'Steady Builder'
      : 'Fresh Starter';

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const roundRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  const neoCard = (x, y, w, h, r, fill, shadow = 10) => {
    ctx.fillStyle = '#111111';
    roundRect(x + shadow, y + shadow, w, h, r);
    ctx.fill();
    ctx.fillStyle = fill;
    roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#111111';
    ctx.stroke();
  };

  // Warm cream background + subtle dot grid
  ctx.fillStyle = '#FFFDF5';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(17,17,17,0.08)';
  for (let gx = 36; gx < W; gx += 42) {
    for (let gy = 36; gy < H; gy += 42) {
      ctx.beginPath();
      ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Top Header Pill
  neoCard(72, 68, 370, 62, 31, '#FFD84D', 6);
  ctx.fillStyle = '#111111';
  ctx.font = '800 24px "Space Grotesk", Inter, sans-serif';
  ctx.fillText('SPENDWISE WRAPPED', 112, 108);

  ctx.fillStyle = '#4F6BFF';
  ctx.font = '800 26px "Space Grotesk", Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(monthLabel.toUpperCase(), W - 72, 108);
  ctx.textAlign = 'left';

  // Main Cobalt Hero Card
  neoCard(72, 168, W - 144, 340, 36, '#4F6BFF', 12);
  ctx.fillStyle = '#FFD84D';
  ctx.font = '800 24px Inter, sans-serif';
  ctx.fillText(`${String(profileName).slice(0, 22).toUpperCase()}'S MONEY VIBE`, 116, 232);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 68px "Space Grotesk", Inter, sans-serif';
  ctx.fillText(persona, 116, 316);

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '700 28px Inter, sans-serif';
  ctx.fillText(`Habit Finance Score: ${score}/100  ·  ${grade}`, 116, 376);

  // Score progress bar inside hero
  ctx.fillStyle = 'rgba(17,17,17,0.35)';
  roundRect(116, 412, W - 232, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#00D67D';
  roundRect(116, 412, Math.max(44, ((W - 232) * Math.min(100, score)) / 100), 34, 17);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#111111';
  roundRect(116, 412, W - 232, 34, 17);
  ctx.stroke();

  // 2x2 Stat Grid
  const cards = [
    { x: 72, y: 552, bg: '#D1FAE5', label: 'SAVINGS RATE', val: `${savingsRate}%`, sub: 'of monthly inflows' },
    { x: 556, y: 552, bg: '#FFF3B0', label: 'TOP CATEGORY', val: topCategory.slice(0, 14), sub: 'highest share' },
    { x: 72, y: 814, bg: '#E9D5FF', label: 'BEST STREAK', val: `${maxStreak} Days`, sub: 'daily money habits' },
    { x: 556, y: 814, bg: '#FFE5D9', label: 'ENTRIES LOGGED', val: `${txs.length}`, sub: totalOut > 0 ? `Tracked in ${sym}` : 'Ready to log' },
  ];

  cards.forEach((c) => {
    neoCard(c.x, c.y, 452, 226, 30, c.bg, 10);
    ctx.fillStyle = '#444444';
    ctx.font = '800 21px Inter, sans-serif';
    ctx.fillText(c.label, c.x + 34, c.y + 56);

    ctx.fillStyle = '#111111';
    ctx.font = '800 50px "Space Grotesk", Inter, sans-serif';
    ctx.fillText(c.val, c.x + 34, c.y + 132);

    ctx.fillStyle = '#333333';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText(c.sub, c.x + 34, c.y + 184);
  });

  // Footer CTA Banner
  neoCard(72, 1094, W - 144, 152, 30, '#111111', 10);
  ctx.fillStyle = '#00D67D';
  ctx.font = '800 22px Inter, sans-serif';
  ctx.fillText('ZERO BANK LOGINS · HABIT-FIRST FINANCE', 116, 1152);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px "Space Grotesk", Inter, sans-serif';
  ctx.fillText('spend-wise-three-livid.vercel.app', 116, 1206);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return false;

  const fileName = `SpendWise-Wrapped-${monthLabel.replace(/\s+/g, '-')}.png`;
  try {
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `My ${monthLabel} SpendWise Wrapped`,
        text: `My ${monthLabel} Money Vibe: ${persona} (${score}/100 Habit Score)!`,
        files: [file],
      });
      return true;
    }
  } catch {}

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
