# ADR-047: Diário e medidas caseiras pelo conector

- **Data**: 2026-12-29
- **Status**: Proposta, altera a [ADR-046](046-claude-connector.md) no que entra no conector e em como ele grava quantidades
- **Decisores**: Kauan Di Nubila
- **Tags**: backend, integração, ia, diário, medidas

## Contexto e problema

No primeiro uso, o dono não conseguiu registrar pelo Claude um alimento que não estava no catálogo nem mexer na lista do dia, porque a ADR-046 deixou isso fora do escopo. E uma troca por ovo foi gravada só em gramas: toda escrita do conector gravava a medida caseira vazia.

## Decisão

### Ferramentas do diário

| Ferramenta | O que faz |
|---|---|
| `quick_add_entry` | Adição rápida: nome, porções, calorias e macros de uma porção |
| `add_diary_entry` | Adiciona um alimento do catálogo a uma refeição |
| `change_diary_entry` | Muda a quantidade, a refeição ou a marca de comido |
| `remove_diary_entry` | Remove uma entrada que não veio do plano |

- Valem as regras do app: entrada do plano não é removida, fica com quantidade zero.
- Antes de adicionar num dia vazio, o conector preenche o dia pelo plano, como a tela faz ao abrir o dia. Sem isso o item novo impediria o plano de ser puxado.
- Uma estimativa de calorias vem do Claude, não do Lyra. A descrição da ferramenta pede para mostrar os números antes de gravar.
- `swap_today_entry` continua valendo só para hoje.

### Medida caseira

- Quando um alimento entra ou é trocado, o conector usa a medida dele na ordem unidade, fatia, lata, garrafa (a ordem da tela e da [ADR-033](033-default-measure-for-existing-plan-items.md)), só se a quantidade fecha em meias medidas. Como na ADR-033, a quantidade não muda: 90 g de ovo viram 2 unidades e 100 g continuam em gramas.
- Mudar só a quantidade mantém a medida que a entrada já tem, arredondada em meias medidas ([ADR-039](039-whole-and-half-measures.md)) pelo valor atual da medida.
- A busca de alimentos passa a devolver as medidas.
- Vale para o diário e para o plano.

## Consequências

- Bom: o que o Claude grava aparece como o que o app grava.
- Ruim: a ordem das medidas passa a existir na tela, na migração `V18` e no domínio de `food`.
- Ruim: pelo conector não dá para forçar gramas num alimento que tem uma dessas medidas; isso se faz no app.
- Ruim: a API REST e o banco não mudam, mas o conector passa a criar alimentos do dono a partir de estimativas.
