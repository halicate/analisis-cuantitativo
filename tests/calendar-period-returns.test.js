const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const html = fs.readFileSync(process.env.ALFABETA_INDEX || path.join(__dirname, '..', 'index.html'), 'utf8');
const source = html.match(/function calendarPeriodReturns[\s\S]*?(?=function bestWorstMonth)/);
assert.ok(source, 'No se encontraron las funciones de rentabilidad temporal');
const context = { Map, Date, isFinite };
vm.runInNewContext(`${source[0]}; this.monthlyReturns = monthlyReturns; this.yearlyReturns = yearlyReturns;`, context);
const { monthlyReturns, yearlyReturns } = context;

const point = (date, vl) => ({ date: new Date(`${date}T00:00:00Z`), vl });
const close = (actual, expected, tolerance = 1e-12) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
};

test('caso sintético: incluye los movimientos en los límites', () => {
  const data = [
    point('2023-12-29', 100), point('2024-01-02', 110), point('2024-01-31', 121),
    point('2024-02-01', 108.9), point('2024-02-29', 119.79), point('2024-12-31', 133.1),
    point('2025-01-02', 146.41), point('2025-01-31', 159.72)
  ];
  const monthly = monthlyReturns(data);
  const yearly = yearlyReturns(data);
  close(monthly.get('2024-01'), 0.21);
  close(monthly.get('2024-02'), -0.01);
  close(monthly.get('2025-01'), 159.72 / 133.1 - 1);
  close(yearly.get(2024), 0.331);
  assert.equal(yearly.has(2023), false);
});

test('viernes fin de mes y lunes siguiente no duplican el salto', () => {
  const data = [point('2024-03-28', 100), point('2024-04-01', 110), point('2024-04-30', 121)];
  const monthly = monthlyReturns(data);
  close(monthly.get('2024-04'), 0.21);
  assert.equal(monthly.size, 1);
});

test('festivos de inicio y fin de año usan las últimas observaciones disponibles', () => {
  const yearly = yearlyReturns([point('2023-12-29', 100), point('2024-01-02', 105), point('2024-12-30', 120)]);
  close(yearly.get(2024), 0.20);
});

test('mes con una única observación sí se calcula con el cierre anterior', () => {
  const monthly = monthlyReturns([point('2024-04-30', 100), point('2024-05-15', 108)]);
  close(monthly.get('2024-05'), 0.08);
});

test('serie iniciada a mitad de mes y año deja vacío el primer periodo', () => {
  const data = [point('2024-06-15', 100), point('2024-06-28', 105)];
  assert.equal(monthlyReturns(data).has('2024-06'), false);
  assert.equal(yearlyReturns(data).has(2024), false);
});

test('año bisiesto reconoce febrero y su cierre anterior', () => {
  const monthly = monthlyReturns([point('2024-01-31', 100), point('2024-02-29', 102)]);
  close(monthly.get('2024-02'), 0.02);
});

test('datos descendentes producen el mismo resultado', () => {
  const data = [point('2024-02-29', 120), point('2024-01-31', 110), point('2023-12-29', 100)];
  close(monthlyReturns(data).get('2024-01'), 0.10);
  close(yearlyReturns(data).get(2024), 0.20);
});

test('año actual incompleto usa su última observación', () => {
  const yearly = yearlyReturns([point('2025-12-31', 100), point('2026-01-02', 105), point('2026-07-10', 115)]);
  close(yearly.get(2026), 0.15);
});

test('fechas duplicadas no crean rentabilidades dobles en los límites', () => {
  const data = [point('2023-12-29', 99), point('2023-12-29', 100), point('2024-01-31', 110)];
  const monthly = monthlyReturns(data);
  close(monthly.get('2024-01'), 0.10);
  assert.equal(monthly.size, 1);
});
