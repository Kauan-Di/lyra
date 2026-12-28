# RFC-002: Nutricionista e cliente

- **Data**: 2026-12-28
- **Status**: Aceita
- **Autor**: Kauan Di Nubila
- **ADRs relacionadas**: [003](../adr/003-nutrient-snapshot-on-log.md), [010](../adr/010-shared-kernel-for-errors.md), [011](../adr/011-diet-plan-and-diary-from-plan.md), [012](../adr/012-user-identity-and-data-ownership.md), [024](../adr/024-offline-cache-and-sync.md), [026](../adr/026-plan-export-and-import.md), [040](../adr/040-desktop-layout.md)

## 1. Resumo

O nutricionista convida o cliente, escreve o plano dele no Lyra e acompanha o que foi comido e o peso. O plano é vivo: o que o nutricionista muda vale para o cliente sem novo envio.

## 2. Motivação

O Lyra já compara o planejado com o que foi comido ([RFC-001](001-lyra-mvp.md)). Quem mais precisa dessa comparação é o nutricionista, que hoje não a vê.

## 3. Objetivos

1. Uma conta pode ativar o modo profissional e continuar tendo o próprio diário.
2. O nutricionista convida por link, e o cliente aceita sabendo o que vai compartilhar.
3. O nutricionista cria e edita o plano do cliente.
4. O nutricionista vê a adesão, o que foi trocado ou pulado e o peso do cliente.
5. Qualquer um dos dois encerra o vínculo quando quiser.

## 4. Fora do escopo

- Chat, agenda e pagamento.
- Anamnese, exames e fotos.
- Nutricionista alterando o diário ou o peso do cliente.
- Verificação do CRN.
- Modelos de plano, comentários e notificações (candidatos a uma etapa seguinte).

## 5. Desenho

### 5.1 Papel

O papel é algo que a conta ganha, não um tipo de conta. Ativar o modo profissional pede o CRN (número e região) e usa o nome da conta. No computador, o menu ganha um seletor entre **Meu diário** e **Consultório**, com telas próprias.

O CRN é declarado, não verificado. O risco é alguém se passar por nutricionista; ele é limitado porque nada é visto sem o cliente aceitar o convite, que mostra o nome e o CRN.

### 5.2 Vínculo

- O nutricionista gera um link de convite, de uso único e com validade de 7 dias. O banco guarda só o hash do código.
- O cliente entra com o Google, vê quem convidou e a lista do que será compartilhado, e aceita ou recusa.
- Um cliente tem no máximo um nutricionista por vez.
- O vínculo encerrado corta o acesso na hora.

### 5.3 De quem é o plano

| Opção | Como é | Custo |
|---|---|---|
| **A. O plano é do cliente e o nutricionista escreve nele** | `diet_plan.user_id` continua sendo o cliente; uma coluna nova, `managed_by`, diz quem pode editar | Uma coluna e a regra de quem edita |
| B. O plano é do nutricionista e o cliente o lê | Toda leitura de plano e de diário passa a olhar o vínculo | Muda as consultas existentes e exige copiar o plano ao encerrar |

**Decidido: A**, como descrito na [ADR-043](../adr/043-live-plan.md). O plano guarda o vínculo pelo qual foi escrito (`care_link_id`), e não o nutricionista: ele é do nutricionista enquanto aquele vínculo estiver ativo, sem nada para desfazer quando termina.

Enquanto isso, o cliente não edita nem apaga o plano. Ele pode duplicar e ativar outro. O nutricionista vê e altera só os planos que escreveu pelo vínculo atual.

### 5.4 O que o "vivo" não alcança

Um dia já preenchido não muda quando o plano muda ([ADR-003](../adr/003-nutrient-snapshot-on-log.md), [ADR-011](../adr/011-diet-plan-and-diary-from-plan.md)). Como o dia de hoje é preenchido ao ser aberto, uma mudança feita à tarde vale **a partir do próximo dia ainda não preenchido**.

### 5.5 Alimentos

Alimentos personalizados e medidas caseiras próprias são privados. Na primeira versão, o nutricionista escolhe só alimentos compartilhados (TACO, catálogo e Open Food Facts): a busca dele não mostra os próprios, que o cliente não enxergaria, nem os do cliente. Levar alimentos do nutricionista para o cliente pode reaproveitar a regra de importação da [ADR-026](../adr/026-plan-export-and-import.md), depois.

### 5.6 Acesso aos dados

- Módulo novo `app.lyra.care`: perfil profissional, convite e vínculo.
- `care` expõe um caso de uso que confere se o nutricionista tem vínculo ativo com o cliente. Os controllers do nutricionista ficam em cada módulo (`plan`, `diary`, `weight`), chamam essa conferência e depois os casos de uso que já existem, com o `UserId` do cliente.
- Sem vínculo, a resposta é `404`, como na [ADR-012](../adr/012-user-identity-and-data-ownership.md).
- O nutricionista só lê diário e peso a partir da data do aceite.
- As rotas do nutricionista ficam fora do cache offline ([ADR-024](../adr/024-offline-cache-and-sync.md)), para dados de cliente não ficarem guardados no aparelho.

### 5.7 Banco

| Tabela | Campos principais |
|---|---|
| `professional_profile` | `user_id`, `crn`, `crn_region`, `created_at` |
| `care_invite` | `code_hash`, `nutritionist_id`, `expires_at`, `used_at` |
| `care_link` | `nutritionist_id`, `client_id`, `accepted_at`, `ended_at`; um vínculo ativo por cliente |
| `diet_plan` | coluna nova `care_link_id`, nula, `on delete set null` |

Apagar a conta apaga o perfil, os convites e os vínculos. Se o nutricionista apaga a conta, o cliente fica com o plano.

### 5.8 API (rascunho)

Só acréscimos; nada que existe muda de formato.

| Rota | Uso |
|---|---|
| `GET`, `PUT` e `DELETE /api/me/professional` | Ver, ativar e desativar o modo profissional ([ADR-041](../adr/041-professional-mode.md)) |
| `POST /api/care/invites` | Gerar convite |
| `POST /api/care/invites/lookup` e `/accept`, com o código no corpo | Ver e aceitar ([ADR-042](../adr/042-care-invite-and-link.md)) |
| `GET /api/care/clients` | Lista de clientes |
| `GET /api/care/clients/diary` | Adesão recente e último registro de cada cliente ([ADR-045](../adr/045-client-list-overview.md)) |
| `GET /api/care/nutritionist` | O nutricionista de quem pergunta |
| `DELETE /api/care/links/{id}` | Encerrar |
| `/api/care/clients/{clientId}/plans`, `/diary`, `/weights` | Plano (leitura e escrita), diário e peso (só leitura) |

## 6. Privacidade

Alimentação e peso são dados sensíveis pela LGPD. O aceite registra a data e o que foi compartilhado, a revogação existe desde a primeira versão e a exportação dos dados do cliente inclui o vínculo. O texto da política de privacidade precisa mudar e merece revisão jurídica.

## 7. Etapas

1. **Modo profissional**: ativar no perfil, seletor no menu e Consultório vazio.
2. **Convite e vínculo**: link, aceite, encerramento e lista de clientes. Os testes de isolamento com três usuários são condição de merge.
3. **Plano vivo**: o nutricionista cria e edita o plano do cliente, e o cliente o vê como somente leitura.
4. **Acompanhamento**: adesão da semana, trocas, itens pulados e peso.

Cada etapa é um PR, com a sua ADR.

## 8. Questões em aberto

| Questão | Proposta |
|---|---|
| O plano novo do nutricionista já entra como ativo? | Sim no primeiro, porque o cliente aceitou o convite; depois o nutricionista escolhe |
| O cliente pode voltar a um plano próprio durante o vínculo? | Sim, e o nutricionista vê que o plano dele não está ativo |
| O nutricionista vê o histórico anterior ao aceite? | Não |
| Atualizar o dia de hoje quando o plano muda? | Não na primeira versão |
