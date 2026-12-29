# ADR-046: Conector do Claude para o dono do Lyra

- **Data**: 2026-12-28
- **Status**: Proposta, alterada pela [ADR-047](047-connector-diary-and-measures.md); complementa a [ADR-012](012-user-identity-and-data-ownership.md) (segunda forma de autenticar, restrita ao conector) e a [ADR-001](001-hexagonal-modular-monolith.md) (módulo novo `connector`)
- **Decisores**: Kauan Di Nubila
- **Tags**: backend, integração, segurança, ia, deploy

## Contexto e problema

O dono do Lyra quer usar o Claude, pelo celular, como o seu nutricionista: acompanhar peso, calorias e o que foi comido, receber um relatório semanal, criar a dieta que passa a ser a ativa e trocar um item sem refazer o plano. A mudança tem de aparecer no app sem copiar, importar ou fazer deploy.

O acesso é só dele. Os outros usuários do Lyra ficam de fora, e os dados de clientes do consultório nunca são expostos ao Claude.

## Fatores de decisão

1. Menor superfície de segurança possível.
2. Funcionar no app do Claude no celular e em tarefas agendadas.
3. Reaproveitar as regras que o app já aplica, sem um segundo caminho de escrita.
4. Não mudar rotas, JSON, erros nem banco que já existem.

## Opções consideradas

Como o Claude chega aos dados:

1. **Servidor MCP dentro do backend.** O Claude chama o Lyra como conector personalizado.
2. **Exportar e importar o plano pelo chat.** Sem código, mas é o fluxo manual que se quer evitar, e não dá acesso a peso nem diário.
3. **Claude com acesso ao banco pela VM.** Passa por fora das regras de domínio, dá acesso aos dados de todos e não funciona no celular.

Como o conector sabe quem é:

1. **Um token fixo, com o hash e o dono na configuração do servidor.**
2. **Tokens numa tabela, gerados numa tela do perfil.** Pede migração, rotas, tela e uma regra para os outros usuários não gerarem.
3. **OAuth.** Necessário quando mais de uma pessoa usar o conector; é muito mais código de segurança.

Quem o Claude é dentro do Lyra:

1. **O próprio dono.** As ferramentas agem sobre a conta dele.
2. **Um usuário nutricionista separado, vinculado ao dono.** Pede outra conta Google, ocupa o vínculo de um nutricionista humano e traz as regras de plano administrado, sem ganho para uma pessoa só.

## Decisão

Servidor MCP no backend, com um token fixo, agindo como o próprio dono.

### Módulo e protocolo

- Módulo novo `app.lyra.connector`, só com `adapter.in`. Ele chama `food`, `plan`, `diary` e `weight` pelas portas de entrada, como as regras de arquitetura já exigem. Ele não tem regra de negócio nem tabela própria.
- Dependência nova: `org.springframework.ai:spring-ai-starter-mcp-server-webmvc` (Spring AI 2.1, que pede Spring Boot 4.2). Escrever o protocolo MCP à mão seria mais código e mais risco.
- Transporte Streamable HTTP sem sessão (`STATELESS`), na rota `/mcp`.
- A API REST e o `docs/api/openapi.json` não mudam.

### Autenticação

- O token é aleatório, de 32 bytes, gerado pelo dono na própria máquina. O Claude o envia em `Authorization: Bearer`, pela opção de cabeçalho do conector.
- O servidor conhece só o SHA-256 do token (`LYRA_CONNECTOR_TOKEN_SHA256`) e o id do dono (`LYRA_CONNECTOR_OWNER_ID`, o `id` que `GET /api/me` devolve), no `deploy/.env`. A comparação é em tempo constante.
- Sem as duas variáveis, o conector fica desligado. Com só uma delas, ou com um dono que não existe, a aplicação não sobe.
- `/mcp` tem a sua própria cadeia de filtros, sem sessão e sem CSRF. Isso é obrigatório: a cadeia atual libera tudo o que não é `/api/**`.
- O token só vale em `/mcp`. Em `/api/**` continua valendo apenas a sessão, então um token vazado não exporta nem apaga a conta.
- Para revogar, troca-se o hash no `.env` e reinicia-se o backend.

### Ferramentas

Primeira entrega, só leitura:

| Ferramenta | O que devolve |
|---|---|
| Plano ativo, lista de planos e um plano | Metas, refeições, itens e substituições |
| Dia do diário | Entradas, o que foi marcado como comido e a diferença para o plano |
| Resumo de um período | O resumo da [ADR-030](030-diary-summary.md), de até 62 dias, usado para comparar semanas |
| Pesos de um período | Registros de peso |
| Busca de alimentos | Catálogo e alimentos do dono |

Segunda entrega, escrita:

| Ferramenta | O que faz |
|---|---|
| Criar plano | Cria uma dieta nova, com as mesmas validações do app |
| Ativar plano | Torna um plano o ativo |
| Mudar item do plano | Troca, acrescenta ou remove um item de uma refeição, mantendo o resto |
| Trocar item de hoje | Troca o alimento de uma entrada do dia de hoje |

- As ferramentas de escrita recebem a quantidade na unidade do alimento (grama, mililitro ou porção). Um item novo entra sem medida caseira.
- Trocar um item por uma das substituições dele faz os dois trocarem de lugar, cada um com a sua quantidade e medida. Trocar por um alimento de fora mantém as substituições. Mudar só a quantidade mantém a medida caseira, arredondada em meias unidades como no app.
- Uma refeição não recebe pelo conector um alimento que já tem, porque depois não daria para dizer qual dos dois mudar.
- A regra de mudança de item fica no domínio de `plan`, e o caso de uso `EditPlanUseCase` trava, lê e grava numa transação só.
- Cada escrita que dá certo vai para o log, com o plano e a refeição ou a entrada.
- As datas seguem o fuso `America/Sao_Paulo`.
- Ler nunca preenche um dia ([ADR-011](011-diet-plan-and-diary-from-plan.md)).
- As ferramentas de escrita se declaram como escrita, para o app do Claude poder pedir aprovação. Essa aprovação é uma configuração do Claude, o servidor não a garante.
- A tarefa agendada de relatório usa só as ferramentas de leitura.
- Um plano administrado por um nutricionista continua sem poder ser alterado, pela regra da [ADR-043](043-live-plan.md). As ferramentas de plano dizem quando é o caso, em `managedByNutritionist`.
- Erro de entrada ou de recurso não encontrado chega ao Claude com a sua mensagem. Qualquer outro erro vai para o log, e o Claude recebe uma mensagem genérica.

### Plano e dia já preenchido

Mudar o plano não muda um dia já preenchido (ADR-011), e o dia de hoje costuma já estar. Por isso "trocar o pré-treino" tem dois efeitos separados: mudar o item do plano vale a partir do próximo dia preenchido, e trocar o item de hoje muda só o diário de hoje. O Claude pergunta qual dos dois, ou os dois.

### Rede

- O `Caddyfile` passa a encaminhar `/mcp` ao backend, com o mesmo limite de 1 MB.
- Uma regra na Cloudflare recusa `/mcp` vindo de fora das [faixas de IP de saída da Anthropic](https://platform.claude.com/docs/en/api/ip-addresses). Ela é uma segunda barreira: outros usuários do Claude saem pelos mesmos IPs, e quem identifica o dono é o token.

## Consequências

- Bom: o app e o Claude usam as mesmas regras e os mesmos dados, então não há nada para sincronizar.
- Bom: mudar a dieta ou pedir relatório não pede deploy; só código novo pede.
- Bom: sem tabela, tela ou rota nova para administrar tokens.
- Ruim: revogar o token exige acesso à VM.
- Ruim: quem entrar na conta do Claude do dono usa o conector.
- Ruim: dados de peso e alimentação passam pelas conversas com o Claude.
- Ruim: nomes de produtos vindos do Open Food Facts chegam à IA e podem trazer texto malicioso; a aprovação das escritas é a defesa.
- Ruim: mudar um item de um plano existente sobrescreve o que havia, sem histórico.
- Ruim: o relatório só conta o que foi marcado como comido no diário (ADR-030).
- Ruim: se a Anthropic mudar as faixas de IP, o conector para até a regra ser atualizada.

## A confirmar na implementação

- A conta do Claude do dono oferece o cabeçalho `Authorization` ao adicionar o conector.
- A proteção contra robôs da Cloudflare não barra as chamadas do Claude.

## Fora do escopo

- OAuth, outros usuários e o nutricionista usando o conector.
- Dados de clientes do consultório.
- Registrar pelo conector o que foi comido ou o peso, e criar alimentos.
- O token por dispositivo do app do iPhone ([ADR-014](014-iphone-app-login-scan-and-distribution.md)).

## Entregas

1. Autenticação, rota e ferramentas de leitura.
2. Ferramentas de escrita.
