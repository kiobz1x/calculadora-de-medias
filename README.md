# Calculadora de média ponderada

Site local em HTML, CSS e JavaScript puro, sem instalação, dependências, serviços, fontes externas ou conexão à internet.

## Abrir

Extraia o ZIP inteiro e abra `calculadora-media/index.html` diretamente no navegador. No ambiente original, o arquivo fica em `/workspace/calculadora-media/index.html`. Mantenha os arquivos da pasta juntos e o JavaScript habilitado. Não é necessário iniciar servidor.

## Calcular a média atual

1. Informe as notas e os pesos. Há duas avaliações iniciais; use **Adicionar nota** ou **Remover** conforme necessário.
2. Informe a média mínima de aprovação (padrão: 7).
3. Selecione **Calcular média**. O resultado mostra média e situação de aprovação.

- Notas e média mínima: de **0 a 10**, inclusive.
- Pesos: números **finitos e maiores que zero**. Use peso 1 para todas as notas se quiser média aritmética.
- Aceita decimais com **vírgula ou ponto**, por exemplo `7,5`, `7.5` e `0,25`. Espaços externos são ignorados. Não aceita separadores de milhar, notação científica, textos, campos vazios, NaN ou infinito.
- A fórmula é `soma(nota × peso) / soma(peso)`.
- Aprovação: média calculada maior ou igual à mínima. O arredondamento de exibição (2 casas) **não é usado para aprovar**. Por exemplo, `6,9999` aparece como `7,00`, mas não atinge mínima `7`.
- Editar nota, peso atual ou média mínima, adicionar ou remover uma avaliação oculta e limpa o resultado antigo e a simulação. É necessário calcular/simular novamente.
- É possível remover todas as avaliações; calcular ou simular nessa condição mostra um erro.

## Simular a próxima avaliação

Antes era possível apenas consultar a média atual. Agora, o formulário **Quanto preciso tirar na próxima avaliação?** também calcula a nota necessária para atingir ou manter a média mínima após **uma** nova avaliação.

1. Preencha as avaliações já realizadas e a média mínima no formulário de cima.
2. No simulador, informe apenas o **peso da próxima avaliação** (finito e maior que zero, padrão: 1).
3. Selecione **Simular nota necessária**. Não é necessário clicar em **Calcular média** antes.

O simulador usa as notas preenchidas, sem adicionar a avaliação futura à lista ou alterar a média atual. O peso futuro pertence somente à simulação; editar esse campo não apaga o cálculo da média atual.

### Resultados possíveis

- **Nota necessária entre 0 e 10:** mostra a menor nota para alcançar a meta. A recomendação é **arredondada para cima em 2 casas decimais**, para não sugerir uma nota insuficiente. Por exemplo, `6,666…` aparece como `6,67`.
- **Meta já atingida e garantida:** mesmo com nota **0** na próxima avaliação, a média final continua na meta ou acima dela. Não exibe uma nota negativa.
- **Meta impossível nesta próxima avaliação:** nem com nota máxima **10** é possível atingir a média mínima com os pesos informados.

**Atenção:** estar acima da média mínima hoje não garante que qualquer nota na próxima prova mantenha a aprovação. Nesse caso, o simulador informa a nota necessária para **manter** a meta. A nota exatamente **10** ainda é alcançável; a nota necessária exatamente **0** é classificada como meta garantida.

### Exemplos

- Nota atual **6**, peso **1**, meta **7**, próxima avaliação com peso **2**: precisa de **7,50**.
- Nota atual **8**, peso **1**, meta **7**, próxima com peso **1**: já atingiu a média atual, mas precisa de **6,00** para mantê-la após a próxima avaliação.
- Nota atual **10**, peso **3**, meta **7**, próxima com peso **1**: meta garantida mesmo com nota **0**.
- Nota atual **0**, peso **1**, meta **7**, próxima com peso **1**: impossível alcançar a meta apenas nessa próxima avaliação, mesmo tirando **10**.

A fórmula é `nota necessária = meta + soma((meta − nota atual) × peso atual) / peso da próxima avaliação`. Para decidir os limites 0/10 e calcular o teto em centésimos, o simulador converte os textos decimais em inteiros escalados (`BigInt`). Assim, resíduos de ponto flutuante não tornam uma nota 10 impossível nem fazem uma nota exata 9,80 virar 9,81. Diferenças reais nos decimais informados são preservadas.

A simulação é invalidada ao editar os dados usados, adicionar ou remover avaliações e ao recalcular a média. Erros são apresentados no próprio formulário do simulador, com foco no aviso, sem modificar os dados informados.

## Testes

Com Node.js instalado, dentro da pasta extraída, sem instalar pacotes:

```sh
node --test core.test.cjs simulator.test.cjs
node --check core.js
node --check app.js
node --check browser-check.js
node --check simulator-browser-check.js
```

O primeiro comando executa os testes existentes e os novos testes do simulador. Os demais verificam a sintaxe dos scripts.

- `core.test.cjs`: conversão decimal, entradas inválidas, média ponderada, aprovação, limites da escala, pesos inválidos, lista vazia, pesos muito grandes e não aprovação por arredondamento visual.
- `simulator.test.cjs`: cálculo da nota necessária, meta garantida, meta impossível, limites 0/10, média atual já atingida, vírgula decimal, validações e pesos extremos.

### Testes na interface real

Os testes de integração não usam dependências. Abra `index.html`, recarregue a página, cole o conteúdo de **um** dos scripts abaixo no console de desenvolvimento e execute. Recarregue a página antes do outro teste e depois para restaurar o estado inicial.

- `browser-check.js`: esperado `passed: 15`. Preserva os testes anteriores de adicionar/remover, foco, cálculo, status, erros e invalidação de resultados.
- `simulator-browser-check.js`: esperado `passed: 34`; também retorna a lista de verificações. Valida os três resultados da simulação, manutenção da média, arredondamento para cima, limites decimais exatos, diferenças decimais reais, entradas inválidas, foco dos erros, invalidação e independência entre simulação e média atual.

## Acessibilidade e limites

Interface em pt-BR com campos rotulados, agrupamento por avaliação, navegação por teclado, foco visível, anúncios de erros/resultados e layout adaptável. Sem armazenamento: recarregar a página apaga os dados. Nenhum dado é enviado.

A média atual mantém o cálculo anterior com ponto flutuante do JavaScript e pesos normalizados; sua apresentação pode perder diferenças muito pequenas. No simulador, a classificação da meta, a aprovação atual usada na mensagem e os centésimos recomendados usam os decimais exatos; `currentAverage` e `requiredGrade` são aproximações numéricas para apresentação/consulta. Um `requiredGrade` positivo menor que o menor número representável é limitado a `Number.MIN_VALUE`, sem afetar a classificação nem os centésimos. O campo `requiredCents` contém o teto exato em centésimos (0 para meta garantida e `null` para impossível), usado pela interface.

Requer um navegador com suporte a `BigInt` (versões modernas de Chrome, Edge, Firefox ou Safari). Textos decimais excessivamente longos podem consumir tempo e memória; não há truncamento silencioso. A ferramenta não substitui regras institucionais de frequência, recuperação, arredondamento oficial ou outros critérios além da média mínima. O simulador considera somente as notas informadas e uma próxima avaliação, sem prever outras provas ou recuperações.

Esta versão implementa apenas o simulador. Salvamento automático e melhorias gerais de validação visual não foram implementados.

## Arquivos

- `index.html`: estrutura e formulários de média e simulação.
- `styles.css`: apresentação responsiva.
- `core.js`: conversão, validação, cálculo e simulação; funciona no navegador e no Node.
- `app.js`: interação dos formulários e apresentação dos resultados.
- `core.test.cjs`: testes automatizados originais com `node:test`.
- `simulator.test.cjs`: testes automatizados do simulador com `node:test`.
- `browser-check.js`: teste original de integração no navegador.
- `simulator-browser-check.js`: teste de integração do simulador no navegador.
- `README.md`: instruções, exemplos e limites.
