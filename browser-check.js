/* Teste de integração executável no console do navegador após abrir index.html.
   Recarregue a página antes de cada execução. Não usa dependências. */
(() => {
  const passed = [];
  const check = (condition, message) => { if (!condition) throw new Error(message); passed.push(message); };
  const rows = () => [...document.querySelectorAll('#rows .grade-row')];
  const edit = (element, value) => { element.value = value; element.dispatchEvent(new Event('input', { bubbles: true })); };
  const submit = () => document.querySelector('#calculator').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  check(rows().length === 2, 'Inicia com duas notas');
  document.querySelector('#add').click();
  check(rows().length === 3 && document.activeElement === rows()[2].querySelector('.grade'), 'Adiciona nota e move foco');
  rows()[2].querySelector('.remove').click();
  check(rows().length === 2, 'Remove nota');
  edit(rows()[0].querySelector('.grade'), '6');
  edit(rows()[1].querySelector('.grade'), '9');
  edit(rows()[1].querySelector('.weight'), '2');
  submit();
  check(!document.querySelector('#result-detail').hidden && document.querySelector('#average').textContent.includes('8,00'), 'Calcula e mostra média ponderada');
  check(document.querySelector('#status').textContent.includes('Aprovado'), 'Mostra aprovação');
  edit(document.querySelector('#minimum'), '9');
  check(document.querySelector('#result-detail').hidden, 'Editar mínima invalida resultado');
  submit();
  check(document.querySelector('#status').textContent.includes('Não aprovado'), 'Mostra reprovação');
  document.querySelector('#add').click();
  check(document.querySelector('#result-detail').hidden, 'Adicionar invalida resultado');
  submit();
  check(!document.querySelector('#error').hidden && document.querySelector('#error').textContent.includes('Nota 3'), 'Exibe erro de campo vazio');
  rows()[2].querySelector('.remove').click();
  submit();
  rows()[0].querySelector('.remove').click();
  check(document.querySelector('#result-detail').hidden, 'Remover invalida resultado');
  edit(rows()[0].querySelector('.grade'), '6,9999');
  edit(document.querySelector('#minimum'), '7');
  submit();
  check(document.querySelector('#average').textContent.includes('7,00') && document.querySelector('#status').textContent.includes('Não aprovado'), 'Arredondamento visual não aprova');
  edit(rows()[0].querySelector('.weight'), '0');
  check(document.querySelector('#result-detail').hidden, 'Editar nota ou peso invalida resultado');
  submit();
  check(document.querySelector('#error').textContent.includes('Peso 1'), 'Exibe erro de peso inválido');
  rows()[0].querySelector('.remove').click();
  submit();
  check(document.querySelector('#error').textContent.includes('pelo menos uma nota'), 'Valida lista vazia');
  check([...document.querySelectorAll('input')].every(input => document.querySelector(`label[for="${input.id}"]`)), 'Campos têm rótulos associados');
  return { passed: passed.length, checks: passed };
})()
