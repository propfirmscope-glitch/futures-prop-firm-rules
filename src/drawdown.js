'use strict';

/**
 * Prop firm drawdown math for futures evaluations and funded accounts.
 *
 * type  'static'   the floor never moves
 *       'eod'      the floor follows the highest end-of-day balance
 *       'intraday' the floor follows the highest equity, open profit included
 * lock  'start'    a trailing floor stops at the starting balance
 *       'start+100' it stops at the starting balance + $100
 *       'none'     it keeps trailing
 */
function drawdownFloor({ size, maxDrawdown, type, lock = 'none', peak = size }) {
  if (!(size > 0) || !(maxDrawdown > 0)) throw new RangeError('size and maxDrawdown must be positive numbers');
  if (!['static', 'eod', 'intraday'].includes(type)) throw new RangeError(`unknown drawdown type: ${type}`);
  if (!['start', 'start+100', 'none'].includes(lock)) throw new RangeError(`unknown lock: ${lock}`);
  if (type === 'static') return { floor: size - maxDrawdown, locked: true };

  const lockLevel = lock === 'start' ? size : lock === 'start+100' ? size + 100 : Infinity;
  const trailing = Math.max(peak, size) - maxDrawdown;
  return { floor: Math.min(trailing, lockLevel), locked: trailing >= lockLevel };
}

/** Dollars left before the account fails or the daily limit is hit. */
function roomLeft({ balance, dailyLoss = null, todayPnl = 0, ...rules }) {
  if (!Number.isFinite(balance)) throw new RangeError('balance must be a number');
  const { floor, locked } = drawdownFloor(rules);
  const toFloor = balance - floor;
  const toDaily = dailyLoss == null ? null : dailyLoss - Math.max(0, -todayPnl);
  const limitedBy = toDaily !== null && toDaily < toFloor ? 'dailyLoss' : 'maxDrawdown';
  return { floor, locked, left: Math.max(0, limitedBy === 'dailyLoss' ? toDaily : toFloor), limitedBy };
}

/** Total profit needed so that the best day is within a consistency cap (0.4 = 40%). */
function profitNeededForConsistency(bestDay, cap) {
  if (!(bestDay >= 0) || !(cap > 0 && cap <= 1)) throw new RangeError('bestDay must be >= 0 and cap between 0 and 1');
  return bestDay / cap;
}

/** Largest whole number of contracts whose stop stays within the risk in dollars. */
function contractsForRisk({ riskUsd, stopTicks, tickValue }) {
  if (!(riskUsd > 0) || !(stopTicks > 0) || !(tickValue > 0)) throw new RangeError('riskUsd, stopTicks and tickValue must be positive numbers');
  return Math.floor(riskUsd / (stopTicks * tickValue) + 1e-9);
}

module.exports = { drawdownFloor, roomLeft, profitNeededForConsistency, contractsForRisk };
