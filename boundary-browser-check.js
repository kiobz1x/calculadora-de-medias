/* Regressões de aprovação e limites decimais exatos.
   Recarregue index.html antes de executar esta IIFE no console do navegador.
   Sem dependências; recarregue depois para restaurar os dados dos formulários. */
(() => {
  'use strict';
  const passed = [];
  const check = (condition, message) => {
    if (!condition) throw new Error(message);
    passed.push(message);
  };
  const $ = selector => document.querySelector(selector);
  const rows = () => [...document.querySelectorAll('#rows .grade-row')];
  const edit = (element, value) => {
    element.value = value;
    element.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const submit = selector => $(`${selector} button[type="submit"]`).click();
  const prepare = (grade = '5', minimum = '5') => {
    for (const [index, row] of rows().entries()) {
      edit(row.querySelector('.grade'), grade);
      edit(row.querySelector('.weight'), index === 0 ? '6' : '1');
    }
    edit($('#minimum'), minimum);
    edit($('#next-weight'), '1');
  };
  const calculationSnapshot = () => JSON.stringify({
    hidden: $('#result-detail').hidden,
    average: $('#average').textContent,
    status: $('#status').textContent,
    precision: $('#precision').textContent,
    approved: $('#result').dataset.approved,
    entries: rows().map(row => [row.querySelector('.grade').value, row.querySelector('.weight').value])
  });
  const noOldResults = () =>
    $('#result-detail').hidden && $('#simulation-detail').hidden &&
    $('#required-grade').hidden && !$('#pending').hidden && !$('#simulation-pending').hidden &&
    !$('#result').hasAttribute('data-approved') && !$('#simulation-result').hasAttribute('data-status') &&
    ['#average', '#status', '#precision', '#required-grade', '#simulation-message', '#simulation-context', '#simulation-precision']
      .every(selector => $(selector).textContent === '');

  check(rows().length === 2, 'Pré-condição: página recarregada com duas avaliações');

  // Aprovação deve usar a razão exata, não a média float intermediária.
  prepare();
  submit('#calculator');
  check($('#error').hidden && !$('#result-detail').hidden && $('#average').textContent === '5,00',
    'Notas 5 com pesos 6/1 e mínima 5 exibem média 5,00');
  check($('#result').dataset.approved === 'true' && $('#status').textContent.includes('Aprovado'),
    'Igualdade exata 5 com mínima 5 aprova apesar do erro intermediário de ponto flutuante');
  const exactBefore = calculationSnapshot();
  submit('#simulator');
  check($('#simulation-error').hidden && !$('#simulation-detail').hidden && $('#simulation-result').dataset.status === 'required',
    'Igualdade exata gera simulação válida com nota necessária');
  check($('#simulation-message').textContent.includes('manter') && !$('#required-grade').hidden && $('#required-grade').textContent === '5,00',
    'currentApproved exato orienta manter a meta com nota 5,00');
  check(calculationSnapshot() === exactBefore, 'Simular igualdade exata preserva média, aprovação e avaliações atuais');

  // Um decimal realmente menor não vira aprovado por arredondar para Number(5).
  prepare('4.9999999999999999');
  submit('#calculator');
  check($('#error').hidden && !$('#result-detail').hidden && $('#average').textContent === '5,00' &&
    $('#result').dataset.approved === 'false' && $('#status').textContent.includes('Não aprovado'),
  '4.9999999999999999 permanece reprovado com mínima 5, mesmo exibindo 5,00');
  const belowBefore = calculationSnapshot();
  submit('#simulator');
  check($('#simulation-error').hidden && !$('#simulation-detail').hidden && $('#simulation-result').dataset.status === 'required' &&
    $('#simulation-message').textContent.includes('Para atingir') && !$('#simulation-message').textContent.includes('manter'),
  'Média realmente abaixo de 5 não recebe mensagem de manter a meta');
  check(calculationSnapshot() === belowBefore, 'Simular valor abaixo da mínima preserva a média atual reprovada');

  const tinyNegative = '-0.' + '0'.repeat(400) + '1';
  const invalidValues = [
    ['acima de 10 além da precisão de Number', '10.0000000000000001'],
    ['negativo não nulo que Number converte em -0', tinyNegative],
    ['acima de 10 com vírgula, espaços e sinal +', ' +10,0000000000000001 '],
    ['negativo não nulo com vírgula e espaços', ' ' + tinyNegative.replace('.', ',') + ' ']
  ];
  for (const [valueName, value] of invalidValues) {
    for (const field of ['grade', 'minimum']) {
      for (const form of ['#calculator', '#simulator']) {
        const label = `${form}, ${field}, ${valueName}`;
        // Cada caso começa com os DOIS resultados antigos realmente preenchidos.
        prepare();
        submit('#calculator');
        submit('#simulator');
        check(!$('#result-detail').hidden && !$('#simulation-detail').hidden &&
          $('#error').hidden && $('#simulation-error').hidden && $('#required-grade').textContent === '5,00',
        `${label}: prepara resultados válidos antes da entrada inválida`);
        edit(field === 'grade' ? rows()[0].querySelector('.grade') : $('#minimum'), value);
        submit(form);
        const error = $(form === '#calculator' ? '#error' : '#simulation-error');
        const expectedField = field === 'grade' ? /Nota 1/i : /mínima/i;
        check(!error.hidden && expectedField.test(error.textContent),
          `${label}: rejeita o decimal exato e identifica o campo no erro`);
        check(document.activeElement === error, `${label}: direciona foco ao erro`);
        check(noOldResults(), `${label}: não deixa média, aprovação ou simulação antigas visíveis ou armazenadas na apresentação`);
      }
    }
  }

  // Os limites inclusivos e o zero matemático continuam válidos nos dois campos.
  const validLimits = [
    ['0', '0,00', true],
    ['10', '10,00', false],
    ['-0', '0,00', true],
    [' +0,00 ', '0,00', true],
    [' +10,00 ', '10,00', false],
    [' -0,000 ', '0,00', true]
  ];
  for (const [value, formatted, isZero] of validLimits) {
    for (const field of ['grade', 'minimum']) {
      const label = `${field} no limite ${JSON.stringify(value)}`;
      prepare(field === 'grade' ? value : '5', field === 'minimum' ? value : '5');
      submit('#calculator');
      const expectedAverage = field === 'grade' ? formatted : '5,00';
      const expectedApproved = field === 'grade' ? !isZero : isZero;
      check($('#error').hidden && !$('#result-detail').hidden && $('#average').textContent === expectedAverage,
        `${label}: calculadora aceita e exibe a média correta`);
      check($('#result').dataset.approved === String(expectedApproved), `${label}: aprovação respeita o limite exato`);
      const before = calculationSnapshot();
      submit('#simulator');
      check($('#simulation-error').hidden && !$('#simulation-detail').hidden &&
        ['required', 'guaranteed', 'impossible'].includes($('#simulation-result').dataset.status),
      `${label}: simulador também aceita o limite inclusivo`);
      check(calculationSnapshot() === before, `${label}: simulador preserva o resultado atual`);
    }
  }
  return { passed: passed.length, checks: passed };
})()
