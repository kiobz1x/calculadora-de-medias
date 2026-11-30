'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
let core = {};
try { core = require('./core.js'); } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }

test('converte decimais com ponto ou vírgula e espaços externos', () => {
  assert.equal(typeof core.parseDecimal, 'function');
  assert.equal(core.parseDecimal(' 7,5 ', 'Nota'), 7.5);
  assert.equal(core.parseDecimal('7.25', 'Nota'), 7.25);
  assert.equal(core.parseDecimal('0', 'Nota'), 0);
});

test('rejeita valores vazios, não decimais, NaN e infinitos com mensagem clara', () => {
  for (const value of ['', ' ', 'NaN', 'Infinity', Infinity, NaN, null, undefined, '1,2.3', 'abc', '0x10', '1e309', '9'.repeat(400)]) {
    assert.throws(() => core.parseDecimal(value, 'Nota 1'), /Nota 1: informe um número decimal finito/);
  }
});

test('calcula média ponderada e aprovação pela média mínima', () => {
  assert.equal(typeof core.calculate, 'function');
  assert.deepEqual(core.calculate([{ grade: '6', weight: '1' }, { grade: '9', weight: '2' }], '7'), { average: 8, minimum: 7, approved: true });
  assert.equal(core.calculate([{ grade: '6,99', weight: '1' }], '7').approved, false);
  assert.equal(core.calculate([{ grade: '7', weight: '1' }], '7').approved, true);
});

test('aprova média exatamente na mínima sem divergência com o simulador', () => {
  const rows = [{ grade: '5', weight: '6' }, { grade: '5', weight: '1' }];
  const result = core.calculate(rows, '5');
  assert.equal(result.approved, true);
  assert.equal(core.simulateNext(rows, '5', '1').currentApproved, result.approved);
});

test('rejeita decimais exatamente acima de dez mesmo quando Number arredonda para dez', () => {
  for (const value of ['10.0000000000000001', ' +10,0000000000000001 ', '10.' + '0'.repeat(400) + '1']) {
    assert.equal(Number(value.trim().replace(',', '.')), 10);
    for (const field of ['grade', 'minimum']) {
      const rows = [{ grade: field === 'grade' ? value : '5', weight: '1' }];
      const minimum = field === 'minimum' ? value : '5';
      const message = field === 'grade' ? /Nota 1: use um valor entre 0 e 10/ : /Média mínima: use um valor entre 0 e 10/;
      assert.throws(() => core.calculate(rows, minimum), message);
      assert.throws(() => core.simulateNext(rows, minimum, '1'), message);
    }
  }
});

test('rejeita negativos não nulos que Number converte em zero negativo', () => {
  const tinyNegative = '-0.' + '0'.repeat(400) + '1';
  for (const value of [tinyNegative, ' ' + tinyNegative.replace('.', ',') + ' ']) {
    assert.equal(Object.is(Number(value.trim().replace(',', '.')), -0), true);
    for (const field of ['grade', 'minimum']) {
      const rows = [{ grade: field === 'grade' ? value : '5', weight: '1' }];
      const minimum = field === 'minimum' ? value : '5';
      const message = field === 'grade' ? /Nota 1: use um valor entre 0 e 10/ : /Média mínima: use um valor entre 0 e 10/;
      assert.throws(() => core.calculate(rows, minimum), message);
      assert.throws(() => core.simulateNext(rows, minimum, '1'), message);
    }
  }
});

test('preserva limites inclusivos, zeros exatos e decimais válidos dentro da escala', () => {
  const tinyPositive = '0.' + '0'.repeat(400) + '1';
  for (const value of ['0', '-0', ' -0,000 ', ' +0,00 ', '10', ' +10,000 ', '9.9999999999999999', tinyPositive]) {
    const rows = [{ grade: value, weight: '6' }, { grade: value, weight: '1' }];
    const result = core.calculate(rows, value);
    const simulation = core.simulateNext(rows, value, '1');
    assert.equal(result.approved, true, `Igualdade exata válida: ${value}`);
    assert.equal(simulation.currentApproved, result.approved);
    assert.equal(simulation.currentAverage, result.average);
  }
});

test('aprovação distingue igualdade e diferenças reais além da precisão de Number', () => {
  for (const [grade, minimum, approved] of [
    ['4.9999999999999999', '5', false],
    ['5.0000000000000001', '5', true],
    ['5', '5.0000000000000001', false],
    ['5', '4.9999999999999999', true],
    [' +5,00 ', ' 5,0 ', true],
    ['0', '0.' + '0'.repeat(400) + '1', false]
  ]) {
    const rows = [{ grade, weight: '6' }, { grade, weight: '1' }];
    const result = core.calculate(rows, minimum);
    assert.equal(result.approved, approved, `${grade} comparado com ${minimum}`);
    assert.equal(core.simulateNext(rows, minimum, '1').currentApproved, approved);
  }
});

test('valida escala, pesos positivos e presença de notas', () => {
  assert.throws(() => core.calculate([], '7'), /Adicione pelo menos uma nota/);
  for (const grade of ['-1', '10.1']) assert.throws(() => core.calculate([{ grade, weight: '1' }], '7'), /Nota 1: use um valor entre 0 e 10/);
  for (const minimum of ['-1', '11']) assert.throws(() => core.calculate([{ grade: '7', weight: '1' }], minimum), /Média mínima: use um valor entre 0 e 10/);
  for (const weight of ['0', '-1', '-0']) assert.throws(() => core.calculate([{ grade: '7', weight }], '7'), /Peso 1: use um valor maior que zero/);
  for (const field of ['grade', 'weight']) assert.throws(() => core.calculate([{ grade: '7', weight: '1', [field]: '' }], '7'), /informe um número decimal finito/);
  assert.throws(() => core.calculate([{ grade: '7', weight: '1' }], ''), /Média mínima/);
  assert.equal(core.calculate([{ grade: '0', weight: '0,5' }], '0').approved, true);
  assert.equal(core.calculate([{ grade: '10', weight: '1' }], '10').average, 10);
});

test('mantém resultado finito com pesos enormes e não aprova por arredondamento visual', () => {
  const huge = '1' + '0'.repeat(308);
  assert.equal(core.calculate([{ grade: '6', weight: huge }, { grade: '10', weight: huge }], '7').average, 8);
  const result = core.calculate([{ grade: '6.9999', weight: '1' }], '7');
  assert.equal(result.average.toFixed(2), '7.00');
  assert.equal(result.approved, false);
});
