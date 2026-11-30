(() => {
  'use strict';
  const form = document.querySelector('#calculator');
  const rows = document.querySelector('#rows');
  const add = document.querySelector('#add');
  const minimum = document.querySelector('#minimum');
  const error = document.querySelector('#error');
  const detail = document.querySelector('#result-detail');
  const pending = document.querySelector('#pending');
  const result = document.querySelector('#result');
  const simulator = document.querySelector('#simulator');
  const nextWeight = document.querySelector('#next-weight');
  const simulationResult = document.querySelector('#simulation-result');
  const simulationDetail = document.querySelector('#simulation-detail');
  const simulationPending = document.querySelector('#simulation-pending');
  const simulationError = document.querySelector('#simulation-error');
  const requiredGrade = document.querySelector('#required-grade');
  let nextId = 0;

  function readEntries() {
    return [...rows.children].map(row => ({
      grade: row.querySelector('.grade').value,
      weight: row.querySelector('.weight').value
    }));
  }

  function invalidateSimulation() {
    simulationDetail.hidden = true;
    requiredGrade.hidden = true;
    for (const id of ['required-grade', 'simulation-message', 'simulation-context', 'simulation-precision']) {
      document.querySelector(`#${id}`).textContent = '';
    }
    delete simulationResult.dataset.status;
    simulationPending.hidden = false;
    simulationPending.textContent = 'Dados alterados. Clique em simular para atualizar.';
    simulationError.hidden = true;
    simulationError.textContent = '';
  }

  function invalidate() {
    invalidateSimulation();
    detail.hidden = true;
    document.querySelector('#average').textContent = '';
    document.querySelector('#status').textContent = '';
    document.querySelector('#precision').textContent = '';
    delete result.dataset.approved;
    pending.hidden = false;
    pending.textContent = 'Dados alterados. Clique em calcular para atualizar.';
    error.hidden = true;
    error.textContent = '';
  }

  function renumber() {
    [...rows.children].forEach((row, index) => {
      row.querySelector('legend').textContent = `Avaliação ${index + 1}`;
      row.querySelector('.remove').setAttribute('aria-label', `Remover avaliação ${index + 1}`);
    });
  }

  function addRow(focus = true) {
    const row = document.querySelector('#row-template').content.firstElementChild.cloneNode(true);
    const id = ++nextId;
    for (const field of ['grade', 'weight']) {
      const input = row.querySelector(`.${field}`);
      input.id = `${field}-${id}`;
      input.name = `${field}-${id}`;
      row.querySelector(`.${field}-label`).htmlFor = input.id;
    }
    row.querySelector('.remove').addEventListener('click', () => {
      const destination = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      renumber();
      invalidate();
      (destination ? destination.querySelector('.grade') : add).focus();
    });
    rows.append(row);
    renumber();
    invalidate();
    if (focus) row.querySelector('.grade').focus();
  }

  form.addEventListener('input', invalidate);
  add.addEventListener('click', () => addRow());
  form.addEventListener('submit', event => {
    event.preventDefault();
    invalidate();
    try {
      const entries = readEntries();
      const calculation = MediaCore.calculate(entries, minimum.value);
      document.querySelector('#average').textContent = calculation.average.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      document.querySelector('#status').textContent = calculation.approved ? 'Aprovado — média mínima atingida.' : 'Não aprovado — média abaixo da mínima.';
      document.querySelector('#precision').textContent = `Mínima: ${calculation.minimum.toLocaleString('pt-BR')}. A média exibida tem 2 casas decimais; a aprovação usa o valor não arredondado.`;
      result.dataset.approved = String(calculation.approved);
      pending.hidden = true;
      detail.hidden = false;
    } catch (failure) {
      error.textContent = failure.message;
      error.hidden = false;
      pending.textContent = 'Corrija os dados indicados e calcule novamente.';
      error.focus();
    }
  });
  nextWeight.addEventListener('input', invalidateSimulation);
  simulator.addEventListener('submit', event => {
    event.preventDefault();
    invalidateSimulation();
    try {
      const simulation = MediaCore.simulateNext(readEntries(), minimum.value, nextWeight.value);
      simulationResult.dataset.status = simulation.status;
      if (simulation.status === 'guaranteed') {
        document.querySelector('#simulation-message').textContent = 'Meta já atingida e garantida: mesmo com nota 0 na próxima avaliação, sua média continuará na meta ou acima dela.';
        document.querySelector('#simulation-precision').textContent = 'Isso vale somente para as avaliações e os pesos informados, incluindo esta próxima avaliação.';
      } else if (simulation.status === 'impossible') {
        document.querySelector('#simulation-message').textContent = 'Meta impossível nesta próxima avaliação: nem com nota 10 sua média atingirá a mínima.';
        document.querySelector('#simulation-precision').textContent = 'Isso vale somente para as avaliações e os pesos informados. Outras avaliações ou regras de recuperação não entram nesta simulação.';
      } else {
        document.querySelector('#simulation-message').textContent = simulation.currentApproved
          ? 'Você já atingiu a média mínima atual. Para manter a meta após a próxima avaliação, tire pelo menos:'
          : 'Para atingir a média mínima após a próxima avaliação, tire pelo menos:';
        // O núcleo calcula o teto exato em centésimos antes da conversão para Number.
        requiredGrade.textContent = (simulation.requiredCents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        requiredGrade.hidden = false;
        document.querySelector('#simulation-precision').textContent = 'A nota necessária é arredondada para cima em 2 casas decimais. A simulação considera apenas esta próxima avaliação.';
      }
      document.querySelector('#simulation-context').textContent = `Média atual: ${simulation.currentAverage.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}. Meta: ${simulation.minimum.toLocaleString('pt-BR')}.`;
      simulationPending.hidden = true;
      simulationDetail.hidden = false;
    } catch (failure) {
      simulationError.textContent = failure.message;
      simulationError.hidden = false;
      simulationPending.textContent = 'Corrija os dados indicados e simule novamente.';
      simulationError.focus();
    }
  });
  addRow(false);
  addRow(false);
  pending.textContent = 'Preencha as notas e clique em calcular.';
  simulationPending.textContent = 'Informe o peso da próxima avaliação e clique em simular.';
})();
