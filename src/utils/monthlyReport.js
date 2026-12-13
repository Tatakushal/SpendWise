/**
 * Opens a clean, print-ready 1-Page Neo-Brutalist Monthly Financial Report Card
 * ready for Save as PDF or direct printing.
 */
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function openMonthlyReportCard({ state, scoreData, netWorthData, user }) {
  const sym = state?.settings?.currencySymbol || '₹';
  const fmt = (n) => `${sym}${Math.round(Math.abs(Number(n) || 0)).toLocaleString('en-IN')}`;
  const txs = state?.transactions || [];

  let income = 0;
  let needs = 0;
  let wants = 0;
  const catMap = {};
  txs.forEach((t) => {
    const a = Math.max(0, Number(t.amount) || 0);
    if (t.bucket === 'income' || t.type === 'income') income += a;
    else if (t.bucket === 'need') {
      needs += a;
      catMap[t.category || 'Essentials'] = (catMap[t.category || 'Essentials'] || 0) + a;
    } else if (t.bucket === 'want') {
      wants += a;
      catMap[t.category || 'Wants'] = (catMap[t.category || 'Wants'] || 0) + a;
    }
  });
  const totalExp = needs + wants;
  const effIncome = income || Number(state?.settings?.monthlyIncome) || 0;
  const savingsRate = effIncome > 0 ? Math.max(0, Math.round(((effIncome - totalExp) / effIncome) * 100)) : 0;

  const topCats = Object.entries(catMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const monthLabel = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const memberName = user?.displayName || state?.settings?.profileName || 'SpendWise Member';
  const persona = scoreData?.benchmark?.persona?.label || 'Adaptive Mode';
  const gradeLabel = typeof scoreData?.grade === 'string' ? scoreData.grade : scoreData?.grade?.label || 'On Track';

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>SpendWise Monthly Report — ${esc(monthLabel)}</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', system-ui, sans-serif; }
    body { background: #FFFDF5; color: #111111; margin: 0; padding: 28px; }
    .sheet { max-width: 820px; margin: 0 auto; background: #fff; border: 3px solid #111; border-radius: 24px; padding: 28px; box-shadow: 8px 8px 0 #111; }
    .row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .badge { display: inline-block; background: #FFD84D; border: 2px solid #111; border-radius: 999px; padding: 4px 12px; font-size: 11px; font-weight: 800; text-transform: uppercase; }
    .grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 20px; }
    .tile { border: 2px solid #111; border-radius: 16px; padding: 14px; box-shadow: 4px 4px 0 #111; }
    .mint { background: #D1FAE5; } .butter { background: #FFF3B0; } .sky { background: #DBEAFE; } .coral { background: #FFE5D9; }
    .k { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #444; }
    .v { font-size: 22px; font-weight: 900; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 14px; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1.5px solid #111; font-size: 13px; }
    th { background: #FFF9E6; font-size: 11px; text-transform: uppercase; }
    .footer { margin-top: 24px; font-size: 11px; color: #555; display: flex; justify-content: space-between; }
    @media print { body { padding: 0; background: #fff; } .sheet { box-shadow: none; border-width: 2px; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="row">
      <div>
        <span class="badge">SpendWise Monthly Financial Statement</span>
        <h1 style="margin:8px 0 2px;font-size:26px;">${esc(memberName)} — ${esc(monthLabel)}</h1>
        <div style="font-size:12px;color:#555;font-weight:700;">Life Mode: ${esc(persona)} · Rating: ${esc(gradeLabel)}</div>
      </div>
      <button class="no-print" onclick="window.print()" style="background:#4F6BFF;color:#fff;border:2px solid #111;border-radius:12px;padding:10px 18px;font-weight:800;cursor:pointer;box-shadow:3px 3px 0 #111;">Save PDF / Print</button>
    </div>

    <div class="grid4">
      <div class="tile mint"><div class="k">Habit Score</div><div class="v">${Math.round(scoreData?.total || 0)}/100</div></div>
      <div class="tile butter"><div class="k">Savings Rate</div><div class="v">${savingsRate}%</div></div>
      <div class="tile sky"><div class="k">Net Worth</div><div class="v">${netWorthData?.netWorth < 0 ? '-' : ''}${fmt(netWorthData?.netWorth || 0)}</div></div>
      <div class="tile coral"><div class="k">Monthly Spend</div><div class="v">${fmt(totalExp)}</div></div>
    </div>

    <h3 style="margin:24px 0 6px;font-size:15px;">Cashflow & Wealth Snapshot</h3>
    <table>
      <tr><th>Metric</th><th>Amount</th></tr>
      <tr><td>Total Income Logged</td><td><strong>${fmt(effIncome)}</strong></td></tr>
      <tr><td>Essential Needs</td><td>${fmt(needs)}</td></tr>
      <tr><td>Lifestyle Wants</td><td>${fmt(wants)}</td></tr>
      <tr><td>Liquid Cash & Bank Accounts</td><td><strong>${fmt(netWorthData?.liquidAssets || 0)}</strong></td></tr>
      <tr><td>Emergency Runway</td><td>${netWorthData?.runwayMonths ?? 0} months</td></tr>
    </table>

    <h3 style="margin:24px 0 6px;font-size:15px;">Top Spending Categories</h3>
    <table>
      <tr><th>Category</th><th>Spent</th></tr>
      ${topCats.length ? topCats.map(([c, v]) => `<tr><td>${esc(c)}</td><td><strong>${fmt(v)}</strong></td></tr>`).join('') : '<tr><td colspan="2">No expenses logged yet this month.</td></tr>'}
    </table>

    <div class="footer">
      <span>Generated by SpendWise · Income-Agnostic Habit Finance</span>
      <span>spend-wise-three-livid.vercel.app</span>
    </div>
  </div>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=900,height=900');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}
