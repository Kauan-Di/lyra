# ADR-048: Sessão guardada no banco

- **Data**: 2026-12-30
- **Status**: Proposta, altera a [ADR-015](015-hosting-on-oracle-always-free.md) (onde a sessão fica)
- **Decisores**: Kauan Di Nubila
- **Tags**: sessão, segurança, deploy

## Contexto e problema

A sessão ficava na memória do backend. Todo deploy ou reinício deslogava todo mundo, e no celular isso incomodava a cada release.

## Opções consideradas

1. **Spring Session JDBC** no Postgres que já existe.
2. **Token de "lembrar de mim"** persistente por cima do login do Google: mais um mecanismo de autenticação para manter.
3. **Deixar como estava**.

## Decisão

Opção 1, com a dependência `spring-boot-starter-session-jdbc`. As tabelas vêm da migração `V24`, com o esquema que o próprio Spring Session publica.

- Cookie, CSRF e duração não mudam nas regras: `HttpOnly`, `Secure`, `SameSite=Lax`. No servidor a sessão de quem entrou vence depois de 30 dias sem uso, e cada requisição renova o prazo; o navegador descarta o cookie 30 dias depois do login. Durante o fluxo do Google ela dura 10 minutos. O nome do cookie passa de `JSESSIONID` para `SESSION`.
- Excluir a conta apaga todas as sessões do usuário, em todos os aparelhos, porque elas guardam nome, e-mail e foto.
- Sessões vencidas são apagadas de hora em hora. O padrão do Spring é a cada minuto, o que não deixaria a Neon suspender o banco. Uma vez por dia deixaria acumular as sessões que qualquer visitante abre em `/oauth2/authorization/google`, que só o limite de requisições da Cloudflare contém.

## Consequências

- Bom: o login sobrevive a deploy e reinício.
- Ruim: o primeiro deploy desta mudança ainda desloga todo mundo uma vez.
- Ruim: o deploy deixa de encerrar as sessões. Para deslogar todo mundo: `delete from spring_session;`.
- Ruim: quem lê o banco consegue usar a sessão de um usuário. Esse acesso já permite ler e alterar todos os dados.
- Ruim: a sessão é gravada com a serialização do Java. Uma troca de versão maior do Spring Security pode não conseguir ler as sessões antigas; nesse caso, o pull request da troca apaga a tabela numa migração.
- Ruim: cada requisição com sessão lê e grava no banco.
- Ruim: um cookie roubado e usado ao menos uma vez a cada 30 dias não vence sozinho. Antes, um deploy o encerrava.
- Ruim: a limpeza acorda a Neon uma vez por hora.
