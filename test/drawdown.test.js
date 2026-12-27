'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { rows: plans } = require('../data/drawdown-rules.json');
const { rows: contracts } = require('../data/contracts.json');
const { drawdownFloor, roomLeft, profitNeededForConsistency, contractsForRisk } = require('../src/drawdown');

const rulesFor = (id, stage) => {
  const p = plans.find((r) => r.id === id);
  return { size: p.account_size, maxDrawdown: p.max_drawdown, type: p.drawdown_type, lock: p[`lock_${stage}`] };
};

test('matches the worked example in Alpha Futures help center (Zero 50K)', () => {
  const rules = rulesFor('alpha-zero-50k', 'evaluation');
  assert.equal(drawdownFloor(rules).floor, 48000);
  assert.equal(drawdownFloor({ ...rules, peak: 50500 }).floor, 48500);
  assert.deepEqual(drawdownFloor({ ...rules, peak: 52000 }), { floor: 50000, locked: true });
  assert.equal(drawdownFloor({ ...rules, peak: 56000 }).floor, 50000);
});

test('FundedNext Flex 50K locks at $50,100', () => {
  const rules = rulesFor('fn-flex-50k', 'evaluation');
  assert.deepEqual(drawdownFloor({ ...rules, peak: 51000 }), { floor: 49500, locked: false });
  assert.deepEqual(drawdownFloor({ ...rules, peak: 51600 }), { floor: 50100, locked: true });
});

test('a floor without a lock keeps trailing; a static one never moves', () => {
  assert.deepEqual(drawdownFloor({ size: 50000, maxDrawdown: 2500, type: 'intraday', peak: 54000 }), { floor: 51500, locked: false });
  assert.equal(drawdownFloor({ size: 50000, maxDrawdown: 2500, type: 'static', peak: 54000 }).floor, 47500);
});

test('room left is the tighter of the floor and the daily limit', () => {
  const base = { size: 50000, maxDrawdown: 2000, type: 'eod', lock: 'start', peak: 51200, balance: 50600 };
  assert.deepEqual(roomLeft(base), { floor: 49200, locked: false, left: 1400, limitedBy: 'maxDrawdown' });
  assert.equal(roomLeft({ ...base, dailyLoss: 1000, todayPnl: -300 }).left, 700);
  assert.equal(roomLeft({ ...base, balance: 49000 }).left, 0);
});

test('matches the consistency example in FundedNext help center', () => {
  assert.equal(profitNeededForConsistency(1500, 0.4), 3750);
});

test('contract count never exceeds the risk', () => {
  const mnq = contracts.find((c) => c.symbol === 'MNQ');
  assert.equal(contractsForRisk({ riskUsd: 200, stopTicks: 80, tickValue: mnq.tick_value_usd }), 5);
  assert.equal(contractsForRisk({ riskUsd: 199, stopTicks: 80, tickValue: mnq.tick_value_usd }), 4);
});

test('bad input throws instead of returning a wrong number', () => {
  assert.throws(() => drawdownFloor({ size: 50000, maxDrawdown: 2000, type: 'weekly' }), RangeError);
  assert.throws(() => roomLeft({ size: 50000, maxDrawdown: 2000, type: 'eod' }), RangeError);
  assert.throws(() => contractsForRisk({ riskUsd: 200, stopTicks: 0, tickValue: 0.5 }), RangeError);
});

test('every plan row is complete and sourced', () => {
  assert.equal(new Set(plans.map((p) => p.id)).size, plans.length);
  for (const p of plans) {
    assert.match(p.source, /^https:\/\//);
    assert.match(p.last_verified, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(['static', 'eod', 'intraday'].includes(p.drawdown_type));
    assert.ok(p.max_drawdown > 0 && p.max_drawdown < p.account_size);
  }
});
