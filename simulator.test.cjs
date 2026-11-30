'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('requiredCents distingue 9.80 exato do excesso real 9.8000000000000001', () => {
  const exact = core.simulateNext([{ grade: '4.2', weight: '1' }], '7', '1');
  const excess = core.simulateNext([{ grade: '4.1999999999999999', weight: '1' }], '7', '1');
  assert.equal(exact.status, 'required');
  assert.equal(exact.requiredCents, 980);
  assert.equal(excess.status, 'required');
  assert.equal(excess.requiredCents, 981);
});

test('simula nota fracionária sem modificar notas nem a média atual', () => {
  const rows = Object.freeze([Object.freeze({ grade: '6', weight: '1' })]);
  const current = core.calculate(rows, '7');
  assert.deepEqual(core.simulateNext(rows, '7', '2'), {
    status: 'required', requiredGrade: 7.5, requiredCents: 750,
    currentAverage: 6, currentApproved: false, minimum: 7
  });
  assert.deepEqual(core.calculate(rows, '7'), current);
  assert.equal(rows.length, 1);
});

test('informa impossível se nem nota 10 alcança a meta', () => {
  assert.deepEqual(core.simulateNext([{ grade: '0', weight: '3' }], '7', '1'), {
    status: 'impossible', requiredGrade: null, requiredCents: null,
    currentAverage: 0, currentApproved: false, minimum: 7
  });
});

test('garante a meta somente quando nota zero na próxima ainda basta', () => {
  for (const weight of ['3', '4']) {
    assert.deepEqual(core.simulateNext([{ grade: '10', weight }], '7.5', '1'), {
      status: 'guaranteed', requiredGrade: 0, requiredCents: 0,
      currentAverage: 10, currentApproved: true, minimum: 7.5
    });
  }
});

test('rejeita peso da próxima avaliação nulo ou negativo com rótulo próprio', () => {
  for (const weight of ['0', '-0', '-1', '-0,5']) {
    assert.throws(() => core.simulateNext([{ grade: '6', weight: '1' }], '7', weight),
      /Peso da próxima avaliação: use um valor maior que zero/);
  }
});

test('aprovação atual não garante aprovação depois da próxima nota', () => {
  for (const [grade, requiredGrade] of [['7', 7], ['8', 6]]) {
    assert.deepEqual(core.simulateNext([{ grade, weight: '1' }], '7', '1'), {
      status: 'required', requiredGrade, requiredCents: requiredGrade * 100,
      currentAverage: Number(grade), currentApproved: true, minimum: 7
    });
  }
});

test('inclui os limites de nota zero e dez sem arredondar o núcleo', () => {
  assert.equal(core.simulateNext([{ grade: '0', weight: '1' }], '0', '1').status, 'guaranteed');
  assert.deepEqual(core.simulateNext([{ grade: '4', weight: '1' }], '7', '1'), {
    status: 'required', requiredGrade: 10, requiredCents: 1000,
    currentAverage: 4, currentApproved: false, minimum: 7
  });
  assert.equal(core.simulateNext([{ grade: '10', weight: '1' }], '10', '1').requiredGrade, 10);
  assert.equal(core.simulateNext([{ grade: '6', weight: '1' }], '7', '3').requiredGrade, 7 + 1 / 3);
  assert.equal(core.simulateNext([{ grade: '3.9999', weight: '1' }], '7', '1').status, 'impossible');
});

test('aceita vírgula e espaços em notas, pesos e mínima', () => {
  assert.deepEqual(core.simulateNext([{ grade: ' 6,0 ', weight: ' 0,5 ' }], ' 7,0 ', ' 1,0 '), {
    status: 'required', requiredGrade: 7.5, requiredCents: 750,
    currentAverage: 6, currentApproved: false, minimum: 7
  });
});

test('reutiliza as mensagens de validação atuais para notas, pesos e mínima', () => {
  const valid = [{ grade: '7', weight: '1' }];
  const cases = [
    [[], '7'], [null, '7'], [valid, ''], [valid, '-1'], [valid, '11'],
    [[{ grade: '', weight: '1' }], '7'],
    [[{ grade: '11', weight: '1' }], '7'],
    [[{ grade: '-1', weight: '1' }], '7'],
    [[...valid, { grade: '7', weight: '' }], '7'],
    [[...valid, { grade: '7', weight: '0' }], '7'],
    [[...valid, { grade: '7', weight: '-1' }], '7']
  ];
  for (const [rows, minimum] of cases) {
    let expected;
    try { core.calculate(rows, minimum); } catch (error) { expected = error; }
    assert.ok(expected);
    assert.throws(() => core.simulateNext(rows, minimum, '1'), { message: expected.message });
  }
});

test('rejeita peso próximo vazio, não decimal ou não finito', () => {
  for (const weight of ['', ' ', 'abc', 'NaN', NaN, 'Infinity', Infinity,
    null, undefined, '1,2.3', '0x10', '1e2', '9'.repeat(400)]) {
    assert.throws(() => core.simulateNext([{ grade: '6', weight: '1' }], '7', weight),
      /Peso da próxima avaliação: informe um número decimal finito/);
  }
});

test('normaliza pesos enormes sem multiplicar nem somar valores que transbordam', () => {
  const huge = '1' + '0'.repeat(308);
  assert.deepEqual(core.simulateNext([
    { grade: '6', weight: huge }, { grade: '8', weight: huge }
  ], '8', huge), {
    status: 'required', requiredGrade: 10, requiredCents: 1000,
    currentAverage: 7, currentApproved: false, minimum: 8
  });
  assert.equal(core.simulateNext([{ grade: '6', weight: huge }], '7', '1').status, 'impossible');
  assert.equal(core.simulateNext([{ grade: '8', weight: huge }], '7', '1').status, 'guaranteed');
  assert.equal(core.simulateNext([{ grade: '6', weight: '1' }], '7', huge).requiredGrade, 7);
});

test('mantém nota mínima quando peso próximo normalizado sofre underflow e déficit é zero', () => {
  const huge = '1' + '0'.repeat(308);
  const tiny = '0.' + '0'.repeat(323) + '5';
  assert.deepEqual(core.simulateNext([{ grade: '7', weight: huge }], '7', tiny), {
    status: 'required', requiredGrade: 7, requiredCents: 700,
    currentAverage: 7, currentApproved: true, minimum: 7
  });
});

test('limite decimal exatamente dez continua alcançável', () => {
  const result = core.simulateNext([{ grade: '4.6', weight: '5' }], '5.5', '1');
  assert.equal(result.status, 'required');
  assert.equal(result.requiredGrade, 10);
});

test('limite decimal exatamente zero continua garantido', () => {
  const result = core.simulateNext([{ grade: '7.2', weight: '3' }], '5.4', '1');
  assert.equal(result.status, 'guaranteed');
  assert.equal(result.requiredGrade, 0);
});

test('diferenças decimais reais perto de zero e dez não são descartadas', () => {
  assert.equal(core.simulateNext([{ grade: '4.5999999999999999', weight: '5' }], '5.5', '1').status, 'impossible');
  const positive = core.simulateNext([{ grade: '7.1999999999999999', weight: '3' }], '5.4', '1');
  assert.equal(positive.status, 'required');
  assert.ok(positive.requiredGrade > 0);
});

test('meta dez detecta déficit de peso minúsculo ao lado de nota dez de peso enorme', () => {
  const huge = '1' + '0'.repeat(308);
  const tiny = '0.' + '0'.repeat(323) + '5';
  const result = core.simulateNext([
    { grade: '10', weight: huge }, { grade: '9', weight: tiny }
  ], '10', huge);
  assert.equal(result.status, 'impossible');
  assert.equal(result.requiredGrade, null);
  assert.equal(result.requiredCents, null);
});

test('aprovação atual conserva déficit minúsculo mesmo quando média aproximada é dez', () => {
  const huge = '1' + '0'.repeat(308);
  const tiny = '0.' + '0'.repeat(323) + '5';
  const rows = [{ grade: '10', weight: huge }, { grade: '9', weight: tiny }];
  const result = core.simulateNext(rows, '10', huge);
  assert.equal(result.currentAverage, core.calculate(rows, '10').average);
  assert.equal(result.currentAverage, 10);
  assert.equal(result.currentApproved, false);
});

test('meta dez é impossível com déficit positivo mesmo que a divisão arredonde para dez', () => {
  const huge = '1' + '0'.repeat(308);
  const tiny = '0.' + '0'.repeat(323) + '5';
  for (const weight of ['1', tiny]) {
    assert.deepEqual(core.simulateNext([{ grade: '9', weight }], '10', huge), {
      status: 'impossible', requiredGrade: null, requiredCents: null,
      currentAverage: 9, currentApproved: false, minimum: 10
    });
  }
});
