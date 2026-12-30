# ADR-049: Só o tema claro

- **Data**: 2026-12-30
- **Status**: Proposta, altera a [ADR-020](020-weight-chart-with-evil-charts.md) (cores por tema) e a [ADR-038](038-security-hardening.md) (`theme.js`)
- **Decisores**: Kauan Di Nubila
- **Tags**: frontend, design, PWA

## Contexto e problema

O app tinha três aparências: sistema, claro e escuro. O autor não gosta do resultado do escuro e usa o claro com o iPhone no escuro. Nesse caso o app abria com uma tela preta antes da clara, porque o que aparece antes de a página carregar segue o aparelho, não a escolha feita no app.

## Opções consideradas

1. **Só o claro**, sem escolha de aparência.
2. **Manter os dois** e corrigir a abertura: a imagem de abertura do iPhone fica fixa desde a instalação, então quem trocasse de tema depois continuaria com a errada.
3. **Esconder a escolha** e deixar o código do escuro: código sem uso para manter.

## Decisão

Opção 1, por enquanto. O escuro pode voltar com uma nova ADR, a partir do histórico do git.

- Saem a escolha de aparência, o `theme.js`, os tokens `.dark` e as imagens de abertura escuras. A escolha já salva nos aparelhos é ignorada.
- As classes `dark:` dos componentes do shadcn/ui ficam, para eles continuarem iguais aos originais. A linha `@custom-variant dark` do `index.css` também fica: sem ela, o Tailwind passa a aplicar essas classes conforme o tema do aparelho.
- As imagens de abertura são escolhidas só por largura e densidade da tela. O iOS 27 lê a altura errada ao adicionar o app e descarta a imagem que testa a altura ([WebKit 326500](https://bugs.webkit.org/show_bug.cgi?id=326500)).

## Consequências

- Bom: a página, a barra de status e a abertura têm uma cor só, sem depender do aparelho.
- Ruim: quem prefere o escuro perde a opção.
- Ruim: quem já tem o app na tela de início só recebe a abertura nova ao remover e adicionar de novo.
