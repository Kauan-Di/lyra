# ADR-044: Acompanhamento do cliente

- **Data**: 2026-12-28
- **Status**: Proposta, complementa a [ADR-043](043-live-plan.md) e a [ADR-030](030-diary-summary.md); complementada pela [ADR-051](051-meal-options.md) (opção de refeição escolhida)
- **Decisores**: Kauan Di Nubila
- **Tags**: backend, frontend, privacidade, nutricionista

## Contexto e problema

O nutricionista precisa saber se o cliente segue o plano, sem poder alterar o diário nem ver o que veio antes do vínculo.

## Fatores de decisão

1. Só o necessário para acompanhar.
2. Nada registrado antes do aceite.
3. Reaproveitar o cálculo do resumo que o cliente já vê.

## Opções consideradas

1. **Uma rota de leitura da semana, com os números prontos, e outra do peso.**
2. **Dar ao nutricionista as rotas do diário do cliente**, e a tela calcula.

## Decisão

Opção 1. A opção 2 exporia o diário inteiro, dia a dia.

- `GET /api/care/clients/{clientId}/diary?from=&to=` devolve o resumo da [ADR-030](030-diary-summary.md), os itens planejados, os seguidos e quantos dos seguidos foram trocados ou comidos em outra quantidade (`changedItems`), e as entradas fora do plano.
- `GET /api/care/clients/{clientId}/weights` devolve os pesos.
- As duas começam no dia do aceite, no fuso `America/Sao_Paulo`. O dia do aceite entra inteiro, inclusive o que foi registrado antes de aceitar. Sem vínculo ativo, respondem `404`.
- **Adesão** é a parte dos itens do plano marcados como comidos, contando só os dias já terminados em que o cliente comeu ou pulou alguma coisa. Item pulado não conta como seguido. Item trocado por qualquer outro alimento e marcado como comido conta como seguido.
- **Fora do plano** são as entradas puladas, trocadas, com outra quantidade ou extras.
- Não há escrita.

## Consequências

- Bom: o número que o nutricionista vê sai das mesmas regras do resumo do cliente.
- Ruim: um dia sem nada marcado não derruba a adesão, só aparece em "dias marcados".
- Ruim: o peso de todo o período é lido e filtrado em memória.
- Neutro: a semana corrente começa vazia na segunda-feira, então a tela abre na semana de ontem.
