# ADR-042: Convite e vínculo entre nutricionista e cliente

- **Data**: 2026-12-28
- **Status**: Proposta, complementa a [ADR-041](041-professional-mode.md) e a [ADR-012](012-user-identity-and-data-ownership.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: backend, frontend, segurança, privacidade

## Contexto e problema

É a primeira vez que uma conta passa a se relacionar com outra. O vínculo precisa nascer só com o aceite do cliente e poder ser encerrado na hora.

## Fatores de decisão

1. Ninguém é ligado a ninguém sem querer.
2. O link não pode ser adivinhado nem ficar gravado em log.
3. A entrada com o Google não pode perder o convite.

## Opções consideradas

1. **Link de convite de uso único.**
2. **Convite por e-mail**, buscando a conta do cliente.

## Decisão

Opção 1. A busca por e-mail revelaria quem tem conta.

- O código tem 32 bytes aleatórios, vale 7 dias e serve uma vez. O banco guarda só o SHA-256 dele.
- O link é `/app/#convite/{código}`. O que vem depois do `#` não chega ao servidor, e as rotas da API recebem o código no corpo, para ele não aparecer em log de acesso.
- Sem sessão, o convite fica no `sessionStorage` durante a entrada com o Google e é esquecido ao aceitar ou recusar.
- Um cliente tem um vínculo ativo por vez, garantido por um índice único parcial. Aceitar um segundo responde `400`, e o convite continua aberto.
- Qualquer um dos dois lados encerra o vínculo. O encerrado continua no banco, com a data, e entra na exportação da conta. Apagar a conta apaga os vínculos e os convites.
- Desativar o modo profissional encerra os vínculos e apaga os convites do nutricionista.
- Convite inexistente, vencido, usado ou do próprio nutricionista responde `404`.

## Consequências

- Bom: o cliente vê quem convidou e o que vai compartilhar antes de qualquer acesso.
- Ruim: `care` usa a porta de entrada de `identity` para os nomes, e `identity` usa a de `care` para a exportação. Os dois módulos passam a se conhecer.
- Ruim: quem receber o link no lugar do cliente pode aceitá-lo. O nutricionista vê o nome de quem aceitou e pode encerrar.
- Ruim: o nutricionista não vê os convites pendentes nem pode cancelar um só.
