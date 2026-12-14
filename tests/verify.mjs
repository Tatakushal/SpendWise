import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

let passed = 0;
async function test(name, fn) {
  await fn();
  console.log(`PASS: ${name}`);
  passed += 1;
}

try {
  const { calculateFinanceScore } = await vite.ssrLoadModule('/src/utils/financeScore.js');
  const { calculateNetWorthScore } = await vite.ssrLoadModule('/src/utils/netWorthScore.js');
  const { createBlankState, createDemoState } = await vite.ssrLoadModule('/src/data/demoData.js');
  const { generateSmartInsights } = await vite.ssrLoadModule('/src/utils/smartInsights.js');
  const { computeAchievements } = await vite.ssrLoadModule('/src/utils/achievements.js');
  const {
    sanitizeText,
    sanitizeEmail,
    generateSaltHex,
    derivePasswordHash,
    checkRateLimit,
  } = await vite.ssrLoadModule('/src/utils/security.js');
  const { openMonthlyReportCard } = await vite.ssrLoadModule('/src/utils/monthlyReport.js');

  await test('Fresh account starts strictly at ₹0, INR, and 0/100', () => {
    const blank = createBlankState('salaried', 'Test');
    const score = calculateFinanceScore(blank);
    const nw = calculateNetWorthScore(blank);
    assert.equal(blank.settings.currency, 'INR');
    assert.equal(blank.settings.currencySymbol, '₹');
    assert.equal(score.total, 0);
    assert.equal(nw.netWorth, 0);
  });

  await test('Habit Finance Score is income-agnostic (1x vs 10x scale)', () => {
    const base = createDemoState('salaried');
    const scaled = structuredClone(base);
    scaled.settings.monthlyIncome *= 10;
    scaled.transactions.forEach((t) => (t.amount *= 10));
    scaled.goals.forEach((g) => {
      g.target *= 10;
      g.saved *= 10;
    });
    const s1 = calculateFinanceScore(base);
    const s2 = calculateFinanceScore(scaled);
    assert.equal(s1.total, s2.total);
  });

  await test('Smart Coach returns valid insights for blank and active workspaces', () => {
    const blank = createBlankState('student', 'Aarav');
    const blankInsights = generateSmartInsights(blank, calculateFinanceScore(blank), calculateNetWorthScore(blank));
    assert.ok(blankInsights.length >= 1);
    assert.ok(!JSON.stringify(blankInsights).includes('undefined'));

    const demo = createDemoState('salaried');
    const demoInsights = generateSmartInsights(demo, calculateFinanceScore(demo), calculateNetWorthScore(demo));
    assert.ok(demoInsights.length >= 1 && demoInsights.length <= 3);
    assert.ok(!JSON.stringify(demoInsights).includes('undefined'));
  });

  await test('Achievements compute 0/8 for blank and 8/8 for complete workspace', () => {
    const blank = computeAchievements({}, { total: 0 }, { liquidAssets: 0 });
    assert.equal(blank.unlockedCount, 0);
    assert.equal(blank.totalCount, 8);

    const full = computeAchievements(
      {
        transactions: [{ id: 1 }],
        assets: [{ id: 1 }],
        habits: [{ completedToday: true }],
        goals: [{ id: 1, saved: 500 }],
        sips: [{ id: 1 }],
        bills: [{ id: 1 }],
      },
      { total: 85 },
      { liquidAssets: 10000 }
    );
    assert.equal(full.unlockedCount, 8);
  });

  await test('Security utilities sanitize text/email, hash with PBKDF2-100k, and rate-limit', async () => {
    assert.equal(sanitizeText('  Hi\u0000\u0007World  ', 20), 'HiWorld');
    assert.equal(sanitizeEmail('  Test@Example.COM  '), 'test@example.com');

    const salt = generateSaltHex();
    const h1 = await derivePasswordHash('StrongPass!123', salt);
    const h2 = await derivePasswordHash('StrongPass!123', salt);
    const hWrong = await derivePasswordHash('WrongPass!123', salt);
    assert.equal(h1, h2);
    assert.notEqual(h1, hWrong);

    const key = `test_rl_${Date.now()}`;
    assert.equal(checkRateLimit(key, 2, 10000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 10000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 10000).allowed, false);
  });

  await test('Monthly PDF Report escapes XSS payloads safely', () => {
    const demo = createDemoState('salaried');
    demo.settings.profileName = '<script>alert("xss")</script>';
    let captured = '';
    const prevWin = globalThis.window;
    globalThis.window = {
      open: () => ({
        document: {
          open: () => {},
          write: (h) => {
            captured += h;
          },
          close: () => {},
        },
        focus: () => {},
        print: () => {},
      }),
    };
    try {
      openMonthlyReportCard({
        state: demo,
        scoreData: calculateFinanceScore(demo),
        netWorthData: calculateNetWorthScore(demo),
        user: { displayName: '<script>alert("xss")</script>' },
      });
    } finally {
      globalThis.window = prevWin;
    }
    assert.ok(!captured.includes('<script>alert("xss")</script>'));
    assert.ok(captured.includes('&lt;script&gt;'));
  });

  console.log(`\nALL TESTS PASSED: ${passed} passed, 0 failed`);
} finally {
  await vite.close();
}
