# ADR-041: Modo profissional e módulo `care`

- **Data**: 2026-12-28
- **Status**: Proposta, complementa a [ADR-012](012-user-identity-and-data-ownership.md) e a [ADR-040](040-desktop-layout.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: backend, frontend, identidade, nutricionista

## Contexto e problema

A [RFC-002](../rfc/002-nutritionist-and-client.md) liga nutricionista e cliente. A primeira etapa precisa dizer quem é nutricionista, sem tirar dessa pessoa o próprio diário.

## Fatores de decisão

1. Uma conta só para quem é nutricionista e também segue uma dieta.
2. Telas separadas para o consultório.
3. Não aumentar o módulo `identity` com regras de outra área.

## Opções consideradas

1. **Papel que a conta ganha ao ativar o modo profissional**, informando o CRN.
2. **Tipo de conta escolhido no primeiro login.**
3. **Papel liberado só depois de o CRN ser aprovado à mão.**

## Decisão

Opção 1.

- Módulo novo `app.lyra.care`, com a tabela `professional_profile` (um perfil por usuário, apagado junto com a conta).
- `GET`, `PUT` e `DELETE /api/me/professional`. O `GET` responde `{"profile": null}` para quem não ativou. `GET /api/me` não muda.
- O CRN é um número de até 8 dígitos, com `/P` quando provisório, e uma região de 1 a 11. Ele é declarado, não verificado.
- A exportação da conta ganha o campo `professional`.
- No computador, quem tem o perfil vê no menu o seletor entre **Meu diário** e **Consultório** (`#consultorio`). No celular o consultório é aberto pelo Perfil.

## Consequências

- Bom: ativar não depende de ninguém, e o diário não muda.
- Bom: o vínculo e o convite das próximas etapas têm um módulo próprio.
- Ruim: qualquer pessoa pode se declarar nutricionista. Nada é visto sem o cliente aceitar o convite; se o Lyra abrir a desconhecidos, a aprovação precisa ser revista.
- Ruim: o perfil não entra no cache offline, então sem internet o seletor some.
