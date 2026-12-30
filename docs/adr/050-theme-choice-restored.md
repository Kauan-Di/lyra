# ADR-050: Volta da escolha de aparência

- **Data**: 2026-12-30
- **Status**: Proposta, substitui a [ADR-049](049-light-theme-only.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: frontend, design, PWA

## Contexto e problema

A ADR-049 tirou o tema escuro, em parte por causa da tela preta que aparecia ao abrir o app no iPhone. Sem o escuro, a tela preta continuou.

No iPhone do autor (iOS 27.2), ela aparece com o aparelho no escuro e some com o aparelho no claro. É a tela de espera do próprio iOS, que segue o aparelho e não usou a imagem de abertura do app.

## Opções consideradas

1. **Voltar com a escolha** entre sistema, claro e escuro.
2. **Manter só o claro**: tira uma opção de quem usa e não resolve a tela preta.

## Decisão

Opção 1, com o mesmo comportamento de antes da ADR-049.

- A cor da barra de status passa a ser definida pelo `theme.js`, antes do React, conforme a escolha.
- As imagens de abertura voltam a ter uma versão clara e uma escura, escolhidas pelo tema do aparelho, a largura e a densidade da tela. A altura continua fora ([WebKit 326500](https://bugs.webkit.org/show_bug.cgi?id=326500)). A troca do endereço da imagem por JavaScript não volta: não há prova de que o iOS a leia.
- A landing e os prints do README continuam no claro.

## Consequências

- Bom: quem prefere o escuro volta a ter a opção.
- Ruim: com o iPhone no escuro e o Lyra no claro, o app ainda abre com uma tela preta. Não conhecemos uma forma confiável de evitar isso em um app web no iOS 27.
