# ADR-043: Plano vivo escrito pelo nutricionista

- **Data**: 2026-12-28
- **Status**: Proposta, complementa a [ADR-042](042-care-invite-and-link.md) e a [ADR-011](011-diet-plan-and-diary-from-plan.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: backend, frontend, plano, nutricionista

## Contexto e problema

O nutricionista precisa escrever o plano do cliente, com as mudanças valendo sem novo envio, e o cliente não pode alterá-lo enquanto o vínculo durar.

## Fatores de decisão

1. Não mudar como o diário, o offline e a exportação leem o plano.
2. O cliente não pode perder o plano quando o vínculo acaba.
3. Um nutricionista vê o mínimo necessário.

## Opções consideradas

1. **O plano é do cliente e guarda o vínculo pelo qual foi escrito.**
2. **O plano é do cliente e guarda o nutricionista**, com a coluna zerada ao encerrar.
3. **O plano é do nutricionista**, e o cliente o lê.

## Decisão

Opção 1.

- `diet_plan.care_link_id` aponta para o vínculo. O plano é administrado enquanto esse vínculo for o ativo do cliente. Encerrar por qualquer caminho devolve o plano ao cliente sem escrever nada, e um vínculo novo não retoma planos antigos.
- O nutricionista usa `/api/care/clients/{clientId}/plans`. Ele vê, cria, altera, ativa e apaga só os planos escritos pelo vínculo atual. Os planos próprios do cliente não aparecem.
- O primeiro plano escrito num vínculo já fica ativo. Depois, o nutricionista escolhe.
- O cliente não altera nem apaga um plano administrado (`400`). Ele pode ler, duplicar, exportar e ativar outro. A tela de leitura passa a existir também no celular.
- Criar e editar o plano do cliente só existe a partir de 1024 px de largura. No celular o nutricionista acompanha, ativa e apaga, mas não escreve: montar uma dieta numa tela estreita fica ruim.
- Os alimentos são conferidos contra o que o cliente enxerga, então o alimento personalizado do nutricionista não entra no plano, e a busca dele nessa tela o esconde.
- Cada escrita do nutricionista trava o vínculo (`for share`) até terminar, então encerrar o vínculo espera a escrita em andamento, e nada é gravado depois do encerramento.
- As respostas de plano ganham o campo `managed`.

## Consequências

- Bom: o diário e o preenchimento do dia não mudam, e não há cópia para sincronizar.
- Bom: o acesso do nutricionista se limita ao que ele escreveu.
- Ruim: um dia já preenchido não acompanha a mudança, que vale a partir do próximo.
- Ruim: nutricionista e cliente podem ativar planos ao mesmo tempo em momentos diferentes; vale a última escolha.
- Ruim: medidas caseiras criadas pelo nutricionista não valem no plano do cliente, e a tela mostra o erro do servidor.
- Ruim: o nutricionista não consegue partir de um plano que o cliente já tinha.
