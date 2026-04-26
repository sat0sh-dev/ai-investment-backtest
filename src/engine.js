// Rule-based AI backtest engine
// Uses price data only: trend, moving averages, volatility, drawdown
// NOT investment advice — educational backtest simulation only

const INITIAL_CAPITAL = 1_000_000;

function computeSMA(prices, window) {
  return prices.map((_, i) => {
    if (i < window - 1) return null;
    const slice = prices.slice(i - window + 1, i + 1);
    return slice.reduce((a, b) => a + b, 0) / window;
  });
}

function computeVolatility(prices, window = 12) {
  return prices.map((_, i) => {
    if (i < window - 1) return null;
    const slice = prices.slice(i - window + 1, i + 1);
    const mean = slice.reduce((a, b) => a + b, 0) / window;
    const variance = slice.reduce((a, b) => a + (b - mean) ** 2, 0) / window;
    return Math.sqrt(variance) / mean; // coefficient of variation
  });
}

// AI judgment: BUY / SELL / HOLD / CASH
function judgeAI(idx, prices, sma12, sma24, vol) {
  if (idx < 24) return { action: 'HOLD', reason: 'warming up' };

  const price = prices[idx];
  const s12 = sma12[idx];
  const s24 = sma24[idx];
  const v = vol[idx];

  // Compute max drawdown from recent 24-month peak
  const recentPeak = Math.max(...prices.slice(Math.max(0, idx - 24), idx + 1));
  const drawdown = (recentPeak - price) / recentPeak;

  // Extreme crash → CASH
  if (drawdown > 0.25 && v > 0.12) return { action: 'CASH', reason: `crash: DD=${(drawdown*100).toFixed(0)}%` };

  // High volatility → SELL partial
  if (v > 0.15) return { action: 'SELL', reason: `volatility spike: ${(v*100).toFixed(1)}%` };

  // Price < both MAs → bearish → SELL
  if (price < s12 && price < s24) return { action: 'SELL', reason: 'below MA12/MA24' };

  // Price above both MAs and recovering from drawdown → BUY
  if (price > s12 && price > s24 && drawdown < 0.05) return { action: 'BUY', reason: 'above MA12/MA24' };

  // Golden cross
  if (s12 > s24 && prices[idx-1] < sma12[idx-1]) return { action: 'BUY', reason: 'golden cross' };

  // Death cross
  if (s12 < s24 && prices[idx-1] > sma12[idx-1]) return { action: 'SELL', reason: 'death cross' };

  return { action: 'HOLD', reason: 'neutral' };
}

function runBacktest() {
  const prices = NIKKEI_MONTHLY.map(r => r[2]);
  const dates = NIKKEI_MONTHLY.map(r => `${r[0]}-${String(r[1]).padStart(2,'0')}`);
  const n = prices.length;

  const sma12 = computeSMA(prices, 12);
  const sma24 = computeSMA(prices, 24);
  const vol = computeVolatility(prices, 12);

  // Index (buy & hold): invest all at start
  const startPrice = prices[0];
  const shares = INITIAL_CAPITAL / startPrice;
  const indexAssets = prices.map(p => shares * p);

  // AI portfolio
  let cash = INITIAL_CAPITAL;
  let holdings = 0; // units held
  let cashRatio = 1.0;

  const aiAssets = [];
  const aiJudgments = [];
  const tradeLogs = [];

  for (let i = 0; i < n; i++) {
    const price = prices[i];
    const { action, reason } = judgeAI(i, prices, sma12, sma24, vol);

    const totalValue = cash + holdings * price;
    const currentCashRatio = cash / totalValue;

    let tradeAction = action;

    if (action === 'BUY' && currentCashRatio > 0.1) {
      // Buy with 80% of available cash
      const invest = cash * 0.8;
      const bought = invest / price;
      holdings += bought;
      cash -= invest;
      tradeLogs.push({ date: dates[i], action: 'BUY', price, reason, value: totalValue });
    } else if (action === 'SELL' && holdings > 0) {
      // Sell 60% of holdings
      const sell = holdings * 0.6;
      cash += sell * price;
      holdings -= sell;
      tradeLogs.push({ date: dates[i], action: 'SELL', price, reason, value: totalValue });
    } else if (action === 'CASH' && holdings > 0) {
      // Liquidate all
      cash += holdings * price;
      holdings = 0;
      tradeLogs.push({ date: dates[i], action: 'CASH', price, reason, value: totalValue });
    } else {
      tradeAction = 'HOLD';
    }

    const newTotal = cash + holdings * price;
    cashRatio = cash / newTotal;

    aiAssets.push(newTotal);
    aiJudgments.push({ action: tradeAction, cashRatio, reason });
  }

  // Compute max drawdown for AI
  let peak = 0, maxDD = 0;
  for (const v of aiAssets) {
    if (v > peak) peak = v;
    const dd = (peak - v) / peak;
    if (dd > maxDD) maxDD = dd;
  }

  let idxPeak = 0, idxMaxDD = 0;
  for (const v of indexAssets) {
    if (v > idxPeak) idxPeak = v;
    const dd = (idxPeak - v) / idxPeak;
    if (dd > idxMaxDD) idxMaxDD = dd;
  }

  return {
    dates,
    prices,
    indexAssets,
    aiAssets,
    aiJudgments,
    tradeLogs,
    summary: {
      aiFinal: aiAssets[n - 1],
      indexFinal: indexAssets[n - 1],
      aiMaxDD: maxDD,
      indexMaxDD: idxMaxDD,
      aiWins: aiAssets[n - 1] > indexAssets[n - 1],
    },
    crisisEvents: CRISIS_EVENTS,
  };
}
