# futures-prop-firm-rules

Drawdown rules of futures prop firm evaluations as open data, with the official source and the date each one was checked. It also includes a small JavaScript library for the math behind them: where the account fails, how much is left to lose today, and how many contracts a stop allows.

No dependencies. Node 18 or newer.

## Why

Two 50K accounts can both say "$2,000 max drawdown" and behave very differently. What matters is when the floor moves (at the close or in real time) and where it stops. Firms explain this in help articles, in different words. Here it is in one table with the same columns for every plan.

## Data

| File | What it has |
| --- | --- |
| [`data/drawdown-rules.json`](data/drawdown-rules.json) · [`.csv`](data/drawdown-rules.csv) | 10 plans of 50K from 4 futures firms: max drawdown, type, daily loss limit and where the floor locks, in the evaluation and once funded |
| [`data/contracts.json`](data/contracts.json) · [`.csv`](data/contracts.csv) | Tick size, tick value and point value of 25 CME Group futures |

Main columns of `drawdown-rules`:

- `drawdown_type`: `eod` follows the highest end-of-day balance, `intraday` follows the highest equity including open profit, `static` never moves.
- `lock_evaluation`, `lock_funded`: where a trailing floor stops. `start` is the starting balance, `start+100` is $100 above it, `none` means it keeps trailing.
- `daily_loss_*`: in USD, `null` when there is no daily limit.
- `source`, `source_plan`, `last_verified`: official pages and the date they were read.

## Library

```js
const { roomLeft, contractsForRisk } = require('./src/drawdown');
const { rows } = require('./data/drawdown-rules.json');

const plan = rows.find((p) => p.id === 'alpha-zero-50k');

roomLeft({
  size: plan.account_size,
  maxDrawdown: plan.max_drawdown,
  type: plan.drawdown_type,
  lock: plan.lock_evaluation,
  dailyLoss: plan.daily_loss_evaluation,
  peak: 51200,     // highest end-of-day balance
  balance: 50600,  // balance now
  todayPnl: -300
});
// { floor: 49200, locked: false, left: 700, limitedBy: 'dailyLoss' }

contractsForRisk({ riskUsd: 200, stopTicks: 80, tickValue: 0.5 }); // 5 MNQ
```

| Function | Returns |
| --- | --- |
| `drawdownFloor(rules)` | The balance where the account fails, and whether the floor is locked |
| `roomLeft(state)` | Dollars left today and which rule sets them |
| `profitNeededForConsistency(bestDay, cap)` | Total profit needed for the best day to fit a consistency cap |
| `contractsForRisk(input)` | Whole contracts that keep the stop within your risk |

`npm test` checks the math against the worked examples published by Alpha Futures and FundedNext. After editing a JSON file, `npm run build` rebuilds the CSV files.

## Limits

- Only 50K plans so far. Other sizes and firms are missing, not assumed.
- Firms change rules without notice. Check `last_verified` and confirm on the firm's site before you pay or trade.
- The library ignores commissions, slippage and firm-specific exceptions such as optional daily limit add-ons.
- This is not financial advice.

## Corrections

Open an issue with the plan and a link to the firm's official page. Rows without an official source are not added.

## Who maintains this

[PropScope](https://propscope.net), a site that compares futures prop firms. PropScope earns affiliate commissions from some of the firms in this dataset, so there are no prices, codes, rankings or affiliate links here. The same math runs in the browser in the [drawdown calculator](https://propscope.net/en/drawdown-calculator/) and the [TP/SL calculator](https://propscope.net/en/futures-tp-sl-calculator/).

## License

Code: [MIT](LICENSE). Data in `data/`: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), credit "PropScope" with a link to this repository or to propscope.net.
