# ADR-040: Layout próprio para o computador

- **Data**: 2026-12-27
- **Status**: Proposta, altera a [ADR-036](036-weight-calendar.md) no calendário aberto em telas largas e complementa a [ADR-032](032-full-screen-food-search-on-phones.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: frontend, ux, desktop

## Contexto e problema

No computador, quase toda tela era a tela do celular esticada: uma coluna estreita, muito espaço vazio e a informação mais importante abaixo da dobra ou ao lado do calendário. O menu lateral tinha quatro links soltos.

## Fatores de decisão

1. Não mudar o celular.
2. Mostrar primeiro o que importa em cada tela, sem blocos soltos nem buracos.
3. Ter onde colocar as próximas áreas do app sem redesenhar o menu.

## Opções consideradas

1. **Só alargar as telas em duas colunas**, mantendo o menu.
2. **Menu agrupado e cada tela redesenhada para a largura.**
3. **Uma página inicial nova no computador**, juntando dia, semana e peso.

## Decisão

Opção 2.

- A partir de 768 px, o menu lateral é o `Sidebar` do shadcn: o botão "Registrar alimento", os grupos "Acompanhar" e "Dieta" e a conta no rodapé. Ele recolhe para ícones, começa recolhido abaixo de 1024 px e lembra a escolha.
- "Registrar alimento" abre `#hoje/adicionar`. No celular essa rota é a página da [ADR-032](032-full-screen-food-search-on-phones.md); no computador é o painel lateral sobre a tela de Hoje.
- A partir de 1024 px, as telas têm layout próprio:
  - **Hoje**: calorias e macros numa faixa no topo, refeições e calendário abaixo.
  - **Resumo**: média e total lado a lado, gráfico na largura toda.
  - **Peso**: registro e calendário do mês lado a lado, histórico fechado abaixo. O calendário fica sempre no mês, o que altera a ADR-036 nessas telas; abaixo de 1024 px ela vale como está.
  - **Plano**: primeiro a lista; o plano aberto, em `#plano/{id}`, mostra as metas no topo e as refeições com as substituições à vista. O editor ocupa a janela inteira.
- Entre 768 e 1023 px, as telas continuam com o layout do celular ao lado do menu.

## Consequências

- Bom: o computador deixa de parecer o celular esticado, e o menu tem lugar para a parte de nutricionista.
- Ruim: Plano tem dois jeitos de mostrar os planos e as ações, um por largura.
- Ruim: o editor em tela cheia cobre o menu e não tem endereço próprio.
- Ruim: 768 px e 1024 px são dois pontos de mudança para testar.
