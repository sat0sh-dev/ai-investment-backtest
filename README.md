# AI Investment Backtest

AI-powered investment backtest simulation: ¥1,000,000 invested in rule-based AI vs. Nikkei 225 index over 25 years (2000–2024).

## Overview / 概要

日経平均株価データのみを使用したルールベースAIによるバックテストシミュレーション。
リーマンショック・コロナショックなどの局面でAIがどう判断したかをドラマチックに可視化。

This is an **educational backtest simulation only**. Not investment advice.

## Setup

```bash
docker compose up -d --build
# Access: http://localhost:8887
```

## Features

- Rule-based AI: SMA crossover + volatility + drawdown signals
- Animated 25-year playback with crisis event annotations
- Real-time HUD: AI judgment, cash ratio, drawdown, AI vs INDEX diff
- Trade log timeline
- Final result comparison

## Disclaimer / 免責

これは過去データを使った教育・可視化目的のバックテストです。将来の投資成果を保証するものではありません。
