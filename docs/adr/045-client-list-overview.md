# ADR-045: Adesão e último registro na lista de pacientes

- **Data**: 2026-12-28
- **Status**: Proposta, complementa a [ADR-044](044-client-follow-up.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: backend, frontend, nutricionista

## Contexto e problema

A lista do Consultório mostra só o nome e a data do vínculo. O nutricionista precisa abrir paciente por paciente para saber quem precisa de atenção.

## Fatores de decisão

1. Uma leitura só para a lista inteira, sem uma chamada nem uma consulta por paciente.
2. A regra de adesão continua em um lugar só, o `FollowUp`.
3. `diary` já depende de `care`; `care` não deve passar a depender de `diary`.

## Opções consideradas

1. **Uma rota nova no módulo `diary`**, `GET /api/care/clients/diary`.
2. **Campos novos em `GET /api/care/clients`**, com `care` chamando `diary`.

## Decisão

Opção 1. A opção 2 cria uma dependência circular entre os dois módulos e derruba a lista inteira quando o cálculo falha.

- A rota devolve, para cada paciente com vínculo ativo, `clientId`, `plannedItems`, `followedItems` e `lastLoggedDate`.
- `plannedItems` e `followedItems` vêm do `FollowUp` da [ADR-044](044-client-follow-up.md), nos sete dias anteriores a hoje.
- `lastLoggedDate` é o último dia, até hoje, com algum item comido ou pulado, a mesma regra que faz um dia contar na adesão. Sem nenhum desde o vínculo, é `null`.
- Nada anterior ao dia do aceite entra.
- O banco recebe três consultas, qualquer que seja o número de pacientes: vínculos, itens da semana e último dia.
- A tela separa quem precisa de atenção: três dias ou mais sem registro, contados do vínculo quando não há nenhum, ou adesão abaixo de 70%. Os dois limites ficam no frontend, em `clientAttention.ts`.
- "Encerrar" sai da lista e vai para o fim da página do paciente.

## Consequências

- Bom: `GET /api/care/clients` não muda, e a lista aparece mesmo quando a adesão não carrega.
- Ruim: a tela faz duas chamadas e junta as respostas pelo `clientId`.
- Ruim: a porcentagem da lista cobre os últimos sete dias, e a da página do paciente cobre a semana do calendário. As duas podem ser diferentes.
- Ruim: a consulta do último dia repete em JPQL a regra de `DiaryEntry.isAnswered`. O teste de contrato do repositório compara as duas para cada tipo de item.
- Neutro: um dia só com itens pulados conta como registro na lista, mas não em "Dias marcados" na página do paciente, que segue a [ADR-030](030-diary-summary.md).
- Neutro: os limites de atenção são iguais para todos os pacientes.
