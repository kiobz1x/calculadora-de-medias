(function (root) {
  'use strict';
  function decimalText(value, label) {
    const text = String(value).trim().replace(',', '.');
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) {
      throw new Error(`${label}: informe um número decimal finito (use vírgula ou ponto).`);
    }
    return text;
  }
  function parseDecimal(value, label) {
    const text = decimalText(value, label);
    const number = Number(text);
    if (!Number.isFinite(number)) {
      throw new Error(`${label}: informe um número decimal finito (use vírgula ou ponto).`);
    }
    return number;
  }
  function parseGrade(value, label) {
    const text = decimalText(value, label);
    const { integer, places } = decimalParts(text);
    // Valide os dígitos originais antes que Number arredonde para 10 ou -0.
    if (integer < 0n || integer > 10n * 10n ** BigInt(places)) {
      throw new Error(`${label}: use um valor entre 0 e 10.`);
    }
    return Number(text);
  }
  function calculate(rows, minimumValue) {
    if (!Array.isArray(rows) || rows.length === 0) throw new Error('Adicione pelo menos uma nota.');
    const minimum = parseGrade(minimumValue, 'Média mínima');
    const entries = rows.map((row, i) => {
      const grade = parseGrade(row.grade, `Nota ${i + 1}`);
      const weight = parseDecimal(row.weight, `Peso ${i + 1}`);
      if (weight <= 0) throw new Error(`Peso ${i + 1}: use um valor maior que zero.`);
      return { grade, weight };
    });
    const maxWeight = entries.reduce((max, row) => Math.max(max, row.weight), 0);
    const sum = entries.reduce((total, row) => total + row.grade * (row.weight / maxWeight), 0);
    const weights = entries.reduce((total, row) => total + row.weight / maxWeight, 0);
    const average = sum / weights;
    // A aprovação usa o mesmo déficit decimal exato do simulador, não a média aproximada.
    const approved = exactProjection(rows, minimumValue, '1').deficit <= 0n;
    return { average, minimum, approved };
  }
  // Inputs have already passed the existing decimal syntax/finite validation.
  // Keep their original digits: converting through Number would erase real
  // differences at the zero/ten boundaries before BigInt could recover them.
  function decimalParts(value) {
    const text = String(value).trim().replace(',', '.');
    const [whole, fraction = ''] = text.split('.');
    return { integer: BigInt(whole + fraction), places: fraction.length };
  }
  function alignDecimals(parts) {
    const places = parts.reduce((max, part) => Math.max(max, part.places), 0);
    return {
      scale: 10n ** BigInt(places),
      values: parts.map((part) => part.integer * 10n ** BigInt(places - part.places))
    };
  }
  function exactProjection(rows, minimumValue, nextWeightValue) {
    const grades = alignDecimals([minimumValue, ...rows.map((row) => row.grade)].map(decimalParts));
    const weights = alignDecimals([nextWeightValue, ...rows.map((row) => row.weight)].map(decimalParts));
    const [minimum, ...values] = grades.values;
    const [next, ...existing] = weights.values;
    const deficit = values.reduce((total, grade, i) => total + (minimum - grade) * existing[i], 0n);
    return { deficit, numerator: minimum * next + deficit, denominator: grades.scale * next };
  }
  function approximateRatio(numerator, denominator) {
    // Round the positive rational once to binary64, without Infinity/Infinity
    // or premature underflow from converting its large integers separately.
    let exponent = numerator.toString(2).length - denominator.toString(2).length;
    if (exponent >= 0 ? numerator < (denominator << BigInt(exponent)) :
      (numerator << BigInt(-exponent)) < denominator) exponent--;
    const shift = Math.max(exponent - 52, -1074);
    const scaledNumerator = shift < 0 ? numerator << BigInt(-shift) : numerator;
    const scaledDenominator = shift > 0 ? denominator << BigInt(shift) : denominator;
    let mantissa = scaledNumerator / scaledDenominator;
    const remainder = scaledNumerator % scaledDenominator;
    if (2n * remainder > scaledDenominator ||
      (2n * remainder === scaledDenominator && mantissa % 2n !== 0n)) mantissa++;
    // A positive exact requirement below binary64's range stays visibly
    // positive; status and cents never depend on this display approximation.
    return Math.max(Number.MIN_VALUE, Number(mantissa) * 2 ** shift);
  }
  function simulateNext(rows, minimumValue, nextWeightValue) {
    const current = calculate(rows, minimumValue);
    const nextWeight = parseDecimal(nextWeightValue, 'Peso da próxima avaliação');
    if (nextWeight <= 0) throw new Error('Peso da próxima avaliação: use um valor maior que zero.');
    const { numerator, denominator, deficit } = exactProjection(rows, minimumValue, nextWeightValue);
    const status = numerator <= 0n ? 'guaranteed' : numerator > 10n * denominator ? 'impossible' : 'required';
    const requiredCents = status === 'guaranteed' ? 0 : status === 'impossible' ? null :
      Number((100n * numerator + denominator - 1n) / denominator);
    return {
      status,
      requiredCents,
      requiredGrade: status === 'guaranteed' ? 0 : status === 'impossible' ? null : approximateRatio(numerator, denominator),
      currentAverage: current.average, currentApproved: deficit <= 0n,
      minimum: current.minimum
    };
  }
  const api = { parseDecimal, calculate, simulateNext };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MediaCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
