# ADR-051: Opções de refeição no plano

- **Data**: 2027-01-01
- **Status**: Proposta, altera a [ADR-011](011-diet-plan-and-diary-from-plan.md) (apagar entrada do plano, posição de origem e ordem das refeições do dia) e complementa a [ADR-025](025-plan-item-alternatives.md), a [ADR-026](026-plan-export-and-import.md) e a [ADR-044](044-client-follow-up.md) (opção escolhida pelo cliente)
- **Decisores**: Kauan Di Nubila
- **Tags**: plano, diário, api, dados, nutricionista

## Contexto e problema

Um almoço pode ter duas versões com calorias e macros parecidos: com feijão e menos arroz, ou sem feijão e mais arroz. As substituições da ADR-025 trocam um alimento por outro dentro de um item, então não cobrem um alimento que some enquanto a quantidade de outro muda. Hoje a pessoa ajusta tudo na mão, todo dia.

Quem monta o plano (a própria pessoa ou o nutricionista) quer deixar as versões prontas. No dia, a pessoa só escolhe uma.

## Fatores de decisão

1. As opções são criadas e editadas só no plano. A tela Hoje apenas escolhe.
2. Escolher uma opção prevista é seguir o plano, não desviar dele.
3. Plano sem opções continua igual na tela, no banco e na API.
4. Nenhuma opção some sem a pessoa pedir.

## Opções consideradas

1. **Opções dentro da refeição**: cada uma com nome e a sua lista de itens.
2. **Um plano por versão**: já funciona, mas troca o dia inteiro, não muda um dia já preenchido e duplica as outras refeições.
3. **Recalcular as quantidades**: tirar o feijão e o app ajustar o arroz. Mudar um alimento não fecha calorias e macros ao mesmo tempo, e a quantidade deixa de ser a prescrita.

## Decisão

Opção 1.

### Plano

- A lista `items` da refeição continua existindo e é a **opção padrão**. A refeição ganha `optionName` (o nome da padrão) e `otherOptions` (lista de `name` e `items`).
- Sem outras opções, `optionName` é nulo e `otherOptions` é vazia. Com outras, todas têm nome, de 1 a 50 caracteres e diferente dentro da refeição, e pelo menos um item. No máximo 5 opções por refeição, contando a padrão.
- Nome, horário e observação são da refeição e valem para todas as opções.
- Os itens de qualquer opção aceitam substituições e medidas caseiras, com as regras de hoje. O limite de 300 alimentos do plano conta todas as opções.
- As metas do plano não mudam, e o servidor não exige que as opções tenham os mesmos macros: a tela mostra a diferença e quem monta decide.

### Não perder opções ao salvar

O `PUT` troca o plano inteiro, então uma tela antiga, que não conhece o campo, apagaria as opções. Se o plano salvo tem alguma opção e o pedido traz uma refeição **sem** o campo `otherOptions`, o servidor responde `400` e pede para atualizar o app. A tela nova sempre manda o campo, mesmo vazio. A regra vale também para a rota do nutricionista.

### Banco

- Tabela nova `planned_meal_option` (id, refeição, ordem e nome), com uma linha por opção, inclusive a padrão (ordem 0). Refeição sem opções não tem linhas.
- `planned_item` ganha `option_order`, com valor 0 para tudo que já existe.
- O id dos itens da opção padrão não muda. O das outras deriva da refeição, da ordem da opção e da ordem do item.
- `diary_entry` ganha `planned_meal_name` e `planned_option_name`, só em entradas do plano. A migração preenche `planned_meal_name` das existentes com a refeição atual da entrada; a opção fica nula.

### Diário

- Preencher o dia usa a opção padrão. Cada entrada guarda a refeição e a opção de origem, como texto, pelo mesmo motivo dos outros dados planejados: o dia não muda quando o plano muda.
- Cada refeição da resposta do dia ganha `options` (nomes, do plano ativo, pela refeição de mesmo nome) e `selectedOption` (da entrada). Um dia preenchido antes de existirem opções, ou cuja opção foi renomeada, vem com `selectedOption` nulo e nenhuma marcada. O `planned` de cada entrada ganha `mealName`, para a tela saber o que a troca vai tirar mesmo quando o item foi movido.
- `POST /api/diary/{date}/meals/option`, com `mealName` e `optionName`, troca a opção e devolve o dia:
  - remove as entradas que vieram daquela refeição do plano, mesmo as movidas para outra refeição, e cria as da opção escolhida, não comidas;
  - mantém as extras e as entradas de outras refeições;
  - escolher a opção que já está no dia não faz nada;
  - responde `404` sem plano ativo, sem essa opção no plano ou sem essa refeição no dia;
  - roda numa transação, com o lock do dia que o preenchimento já usa. Alterar uma entrada (`PATCH`) e marcar a refeição inteira passam a usar o mesmo lock: sem ele, marcar durante a troca poderia recriar a entrada que acabou de sair ou perder a marcação.
- A origem continua calculada como na ADR-011. Como o planejado passa a ser o da opção escolhida, os itens dela são `PLANNED`, e o resumo e a adesão contam a troca como plano seguido.

### Acompanhamento do nutricionista

- O nutricionista vê qual opção o cliente comeu em cada dia. `GET /api/care/clients/{clientId}/diary` ganha `chosenOptions`, uma lista de `date`, `mealName` e `optionName`.
- Uma refeição só entra na lista quando pelo menos um item da opção foi marcado como comido. O dia já abre com a opção padrão, então sem essa regra ela apareceria como escolha de quem não marcou nada.
- Refeição sem opções, ou preenchida antes de elas existirem, não entra. O nome é o que valia no dia, mesmo que o plano tenha mudado depois.
- Valem os limites da ADR-044: só leitura, a partir do dia do aceite e com vínculo ativo.
- Escolher uma opção não aparece em "O que mais saiu do plano" nem baixa a adesão.

### O que muda na ADR-011

- **Apagar entrada do plano**: continua proibido para a pessoa. A troca de opção é a única exceção, porque põe outro planejado no lugar.
- **Posição de origem**: `planned_slot` numera primeiro os itens das opções padrão, como hoje, e depois os das outras. Assim, criar uma opção não desloca os dias já preenchidos. O índice único por dia vira um índice comum de usuário e data: se o plano mudou depois do preenchimento, a opção nova pode cair num número já usado, e a troca falharia. O lock do dia já impede o preenchimento duplicado, e a busca das substituições confere também o alimento.
- **Ordem das refeições do dia**: passa a ser a do plano ativo, com as refeições que não estão nele depois. Hoje é a ordem de criação das entradas, e a troca jogaria o almoço para depois do jantar. Dentro da refeição, os itens do plano vêm antes das extras.

### Telas

**Plano** (próprio e do cliente):

- "Adicionar opção" copia a opção aberta, com as substituições, e pede o nome das duas quando é a primeira vez.
- Uma opção aparece por vez, com um seletor. Cada uma mostra o seu total e a diferença para a padrão.
- Dá para renomear, remover (com confirmação) e tornar padrão. Ao sobrar uma só, a refeição volta a não ter opções.
- A soma do dia usa as opções padrão.
- A leitura do plano mostra todas as opções.

**Semana do cliente** (nutricionista):

- Um card "Opções escolhidas" mostra, por refeição, quantas vezes cada opção foi comida na semana ("Almoço: Com feijão 4x, Sem feijão 2x"). Abrir uma opção lista os dias, como em "O que mais saiu do plano".
- O card só aparece quando há alguma opção na semana.

**Hoje**:

- Quando a refeição tem opções, o nome dela vira um botão, com a opção do dia escrita embaixo. Tocar abre um menu com as opções. Um seletor sempre visível foi testado e ocupava espaço demais no card. Refeição sem opções continua só com o nome. Não há como criar, renomear ou editar opções ali. Ajustar quantidade e trocar alimento continuam valendo só para o dia.
- Se alguma entrada que vai sair foi comida, pulada, trocada, ajustada ou movida, a tela pede confirmação antes.
- Durante o envio o menu fica bloqueado, para um toque repetido não disparar duas trocas. Se falhar, volta à opção anterior e mostra o erro.
- Os alimentos da opção nova entram com a mesma animação da troca de dia, do lado em que ela está no menu. Os números aparecem já com o valor final.
- Sem internet o menu abre, mas não deixa trocar. Marcações pendentes são enviadas antes da troca.

### Exportação, importação e conector

- O arquivo do plano e a exportação da conta ganham os campos novos, opcionais. As versões continuam `1`.
- O conector do Claude mostra as opções do plano e a escolhida no dia. As ferramentas que alteram itens do plano recusam uma refeição com opções e orientam a usar o app; nas outras refeições, mantêm as opções do plano intactas.

## Consequências

- Bom: trocar de versão é um toque, sem conta nem digitação.
- Bom: quem lê só `items` continua recebendo uma refeição válida, a padrão.
- Bom: o diário sabe qual opção foi escolhida, mesmo que o plano mude depois, e o nutricionista vê qual versão o cliente prefere.
- Ruim: trocar a opção desfaz as marcações e os ajustes daquela refeição.
- Ruim: todo código que copia uma refeição precisa levar as opções junto; os testes de salvar, duplicar, importar e exportar precisam cobrir isso.
- Ruim: nos dias antigos, o seletor e a ordem das refeições seguem o plano ativo de hoje, como as metas e as observações.
- Ruim: voltar para uma versão anterior do backend depois de criar opções faria os itens de todas aparecerem juntos na refeição.

## Fora do escopo

- Calcular quantidades para igualar as opções.
- Opção por dia da semana ou lembrar a última escolhida.
- Trocar de opção sem internet.
- Criar, editar ou escolher opções pelo conector.
