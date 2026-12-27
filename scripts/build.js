'use strict';
// Rebuilds the CSV files from the JSON files. JSON is the source of truth.
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'data');
const cell = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
for (const name of ['drawdown-rules', 'contracts']) {
  const { rows } = JSON.parse(fs.readFileSync(path.join(dir, `${name}.json`), 'utf8'));
  const cols = Object.keys(rows[0]);
  const csv = [cols, ...rows.map((r) => cols.map((c) => r[c]))].map((r) => r.map(cell).join(',')).join('\n');
  fs.writeFileSync(path.join(dir, `${name}.csv`), csv + '\n');
}
