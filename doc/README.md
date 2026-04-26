# AI Investment Backtest - Technical Documentation

## Directory Structure

```
ai-investment-backtest/
├── PROMPT.md
├── README.md
├── CONVERSATION.md
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
├── .gitignore
├── doc/
│   └── README.md
└── src/
    ├── index.html           # Main backtest visualization app
    ├── summary.html         # YouTube Shorts intro card
    ├── data.js              # Embedded Nikkei 225 monthly data + crisis events
    ├── engine.js            # Rule-based AI backtest engine
    └── narration-script.json
```

## Libraries Used

| Library | Version | Purpose |
|---------|---------|---------|
| nginx | alpine | Static file server |
| (none) | - | Pure vanilla JS, no external JS dependencies |

## Container Data Flow

```mermaid
graph TD
    Browser -->|HTTP GET :8887| nginx
    nginx -->|serve static| index.html
    index.html -->|script src| data.js
    index.html -->|script src| engine.js
    engine.js -->|reads NIKKEI_MONTHLY| data.js
    engine.js -->|returns BacktestResult| index.html
    index.html -->|Canvas 2D API| Chart[Animated Chart]
```

## Module Data Flow

```mermaid
graph LR
    subgraph data.js
        NIKKEI_MONTHLY[Monthly Prices Array]
        CRISIS_EVENTS[Crisis Event Annotations]
    end

    subgraph engine.js
        computeSMA[computeSMA window=12/24]
        computeVolatility[computeVolatility cv=σ/μ]
        judgeAI[judgeAI → BUY/SELL/HOLD/CASH]
        runBacktest[runBacktest]
    end

    subgraph index.html
        drawChart[drawChart Canvas]
        updateHUD[updateHUD DOM]
        AnimLoop[setInterval 120ms]
    end

    NIKKEI_MONTHLY --> computeSMA
    NIKKEI_MONTHLY --> computeVolatility
    computeSMA --> judgeAI
    computeVolatility --> judgeAI
    judgeAI --> runBacktest
    runBacktest --> AnimLoop
    AnimLoop --> drawChart
    AnimLoop --> updateHUD
    CRISIS_EVENTS --> drawChart
```

## AI Strategy Rules

| Condition | Action | Reason |
|-----------|--------|--------|
| Drawdown > 25% AND Volatility > 12% | CASH | crash detection |
| Volatility > 15% | SELL 60% | volatility spike |
| Price < SMA12 AND Price < SMA24 | SELL 60% | bearish trend |
| Price > SMA12 AND Price > SMA24 AND DD < 5% | BUY 80% cash | bullish trend |
| SMA12 crosses above SMA24 | BUY | golden cross |
| SMA12 crosses below SMA24 | SELL | death cross |
| otherwise | HOLD | neutral |
