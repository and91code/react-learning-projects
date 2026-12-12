# Plano: Apresentação e Filtros dos Catálogos de Fichas

## Objetivo

Padronizar as páginas `/listas-musculares`, `/fichas-prontas` e `/fichas` para que usem os mesmos filtros e alternância de visualização, oferecer cards compactos em duas colunas e uma tabela com informações comparáveis, e simplificar as ações disponíveis em cada listagem.

## Decisões confirmadas

- As três páginas terão os filtros Grupo muscular, Nível e Busca, seguidos pelo controle para alternar entre cards e tabela.
- O filtro de grupo muscular permitirá selecionar vários grupos nas três páginas. A filtragem seguirá o comportamento atual de corresponder a qualquer grupo selecionado.
- A ficha personalizada ganhará um campo de nível, utilizado na filtragem e na tabela.
- Para fichas personalizadas antigas sem nível, solicitar ao usuário que escolha o nível ao editar a ficha.
- A duração estimada foi descartada. Não adicionar campo, cálculo, coluna ou filtro de duração estimada.
- Em `/fichas-prontas`, o botão “Usar ficha” ficará no modal de visualização, não no card da listagem.
- Em `/fichas`, remover a ação Excluir dos cards da listagem. A edição da ficha já possui um fluxo de exclusão; mantê-lo nesse contexto.
- Persist each catalog's filters independently in session storage and restore them when the user returns to that page. Keep the cards/table choice at its default on each visit.
- Use an icon-only cards/table toggle with an accessible name and tooltip. The three catalog preview actions use the same visible label, “Visualizar”.

## Situação atual

- `/listas-musculares` já apresenta cards em duas colunas, usa filtros de grupo muscular e nível e tem busca. O filtro de grupo aceita atualmente um grupo por vez.
- `/fichas-prontas` usa filtros de grupo, nível e busca; o grupo aceita múltiplas seleções. Os cards atuais ocupam quatro colunas em telas grandes, exibem tags e incluem a ação de iniciar/usar ficha.
- `/fichas` apresenta cards, mas não possui filtros nem alternância para tabela; cada card tem ações para usar, editar e excluir. O editor da ficha já permite excluí-la.
- O schema atual de ficha personalizada não contém nível. Os catálogos de fichas prontas e listas musculares já possuem nível.
- A quantidade de exercícios pode ser calculada a partir dos exercícios de cada lista. Tags de fichas podem ser reunidas das listas vinculadas.

## Comportamento e apresentação

### Filtros compartilhados

As três páginas apresentarão, nesta ordem:

1. **Grupo muscular:** seleção múltipla com opção para limpar/mostrar todos os grupos.
2. **Nível:** opções existentes Baixo, Médio e Alto, além da opção para mostrar todos.
3. **Busca:** campo de texto para buscar pelo nome e pelos dados textuais já disponíveis em cada tipo de catálogo.
4. **Visualização:** controle Card/Tabela colocado por último, após os filtros.

O estado dos filtros será aplicado apenas aos resultados da página correspondente. A seleção de múltiplos grupos deve seguir a regra “corresponde a qualquer um dos grupos selecionados”. Sem grupos selecionados, não se restringe por grupo muscular. Os filtros de grupo, nível e busca atuam em conjunto.

### Cards

- Manter o padrão visual de `/listas-musculares` e a grade responsiva em duas colunas nas telas maiores, empilhando os cards em telas estreitas.
- Aplicar o mesmo espaçamento, hierarquia tipográfica e tratamento de ações aos cards de fichas prontas e fichas personalizadas.
- Reuse a shared catalog-card component so all three pages retain the same order: level, icon and name, summary information, divider, then right-aligned actions.
- Omitir as tags dos cards para reduzir a altura e o volume de conteúdo. As tags continuam disponíveis na visualização em tabela e no modal de detalhes quando aplicável.
- Mostrar no card o nome e as informações resumidas relevantes para aquele catálogo, incluindo quantidade de exercícios e nível quando disponível.
- Não incluir duração estimada.

### Tabela

O modo Tabela terá as colunas, nesta ordem:

1. Nome
2. Tags
3. Quantidade de exercícios
4. Nível

Não haverá coluna de tempo estimado, conforme decisão confirmada.

- Listas musculares: tags e nível vêm do registro do catálogo; quantidade é a contagem de `exercises`.
- Fichas prontas: tags e nível vêm do registro da ficha pronta; quantidade é a soma de exercícios das listas.
- Fichas personalizadas: tags são a união das tags das listas; quantidade é a soma de exercícios; nível vem do novo campo obrigatório da ficha.
- Ações disponíveis devem continuar acessíveis no modo tabela sem alterar os contratos existentes de ativação, edição ou visualização.
- Em telas estreitas, a tabela deve preservar leitura e acesso às ações, usando o padrão responsivo já adotado pelo projeto (por exemplo, rolagem horizontal contida), sem transformar silenciosamente as colunas em uma disposição que esconda dados.

### Modal e ações em `/fichas-prontas`

- Remover a ação “Usar ficha” dos cards.
- Manter a ação de visualizar, abrindo o modal somente leitura existente.
- Dentro do modal, disponibilizar “Usar ficha”, com o estado de carregamento e o tratamento de erro já existentes.
- Fechar ou manter o modal após iniciar a ficha conforme o comportamento atual de navegação/ativação; não mudar a navegação além do necessário para mover a ação para o modal.
- A ação deve estar acessível por teclado e apresentar nome acessível e estado desabilitado durante a ativação.

### Ações em `/fichas`

- Cada ficha terá ações “Usar”, separador visual vertical e botões “Visualizar” e “Editar”.
- O separador terá 2 px de largura e altura alinhada à altura dos botões do grupo, não será interativo e será ocultado da árvore de acessibilidade.
- “Visualizar” abre um modal somente leitura com os detalhes e listas/exercícios da ficha.
- “Editar” navega para a tela de edição já existente.
- Remover “Excluir” da página de listagem. Preservar a opção de exclusão já existente dentro do fluxo de edição da ficha.
- Não duplicar os handlers de ativação, edição ou exclusão nas novas representações: cards e tabela devem usar as mesmas ações.

## Campo de nível nas fichas personalizadas

- Adicionar `level` ao schema e tipo de `WorkoutSheet`, usando os valores do enum de dificuldade existente.
- Incluir o campo no formulário de criação e edição e validar que a nova ficha tenha nível antes de salvar.
- Ao abrir uma ficha antiga que não tenha nível, exigir que o usuário escolha o nível ao editar; não atribuir automaticamente um valor ou assumir um nível.
- A listagem deve representar uma ficha legada sem nível como pendente de classificação e não deve tratá-la como correspondência a um filtro específico de nível até o usuário definir o valor.
- Verificar se outras fontes que criam fichas personalizadas (incluindo seleção de listas musculares) passam a fornecer o nível. Não inventar um nível por origem: aplicar o mesmo fluxo que solicita a escolha ao usuário antes de salvar.
- Preservar leitura de documentos antigos o suficiente para que possam ser abertos e completados. O parser não deve impedir a recuperação desses documentos antes da escolha do nível.

## Plano de implementação

### Fase 1 — Ajustar o contrato do nível

- Atualizar schema, tipos, validação do formulário, criação e atualização de fichas.
- Permitir carregar documentos antigos sem nível em um estado explicitamente pendente, sem atribuir um default.
- Fazer a edição de uma ficha antiga solicitar a escolha do nível e impedir salvamento enquanto o campo estiver ausente.
- Atualizar fixtures, dados de teste e fluxos que criam fichas personalizadas.

**Critério de saída:** fichas novas sempre salvam nível; fichas antigas continuam carregáveis e exigem classificação explícita para edição/salvamento.

### Fase 2 — Padronizar filtros e alternância de visualização

- Extrair ou compor controles compartilhados para Grupo muscular (múltipla seleção), Nível, Busca e Card/Tabela, seguindo os padrões locais do projeto.
- Colocar a alternância de visualização sempre depois dos três filtros.
- Manter os filtros independentes por rota e compor as condições de filtragem corretamente.
- Keep cards as the initial view on each visit. Persist filter values per catalog route in session storage; do not persist the view toggle.
- Adicionar testes para grupos múltiplos, filtros combinados, busca, nível pendente e alternância de apresentação.

**Critério de saída:** as três rotas oferecem os mesmos controles, ordem e comportamento de filtros.

### Fase 3 — Uniformizar cards

- Ajustar `/fichas-prontas` e `/fichas` para o padrão visual compacto de `/listas-musculares`.
- Usar duas colunas em telas maiores e uma coluna em telas estreitas.
- Remover tags do conteúdo dos cards.
- Exibir dados de resumo pertinentes sem estimativa de duração.
- Manter estados de carregamento, vazio, erro, seleção e ativação.

**Critério de saída:** cards das três páginas apresentam o mesmo padrão visual responsivo sem excesso de tags.

### Fase 4 — Criar visualização tabular

- Implementar tabela compartilhada ou uma composição comum para as três coleções, com colunas Nome, Tags, Quantidade de exercícios e Nível.
- Criar os valores derivados para quantidade de exercícios e união das tags de cada ficha.
- Representar nível ausente de fichas antigas sem inferir/atribuir valor.
- Adaptar ações por tipo de registro sem perder acesso no layout estreito.

**Critério de saída:** alternar entre cards e tabela não muda os resultados filtrados nem remove ações disponíveis.

### Fase 5 — Reorganizar ações e visualização detalhada

- Em `/fichas-prontas`, mover “Usar ficha” para o modal somente leitura e removê-lo do card.
- Em `/fichas`, adicionar modal somente leitura, manter navegação para editar e agrupar “Usar”, separador vertical de 2 px e as ações de visualizar/editar.
- Remover a ação de exclusão da listagem, preservando a exclusão no editor existente.
- Reutilizar os estados de carregamento, confirmação e tratamento de falha já disponíveis.

**Critério de saída:** cada catálogo expõe ações no local definido, sem alterar acidentalmente as operações existentes.

### Fase 6 — Testes e validação

- Atualizar/criar testes de filtros, renderização em card e tabela, conteúdo dos modais, ações, responsividade e níveis antigos.
- Testar criação, edição, leitura e atualização Firestore de fichas com nível.
- Verificar que fichas antigas podem ser lidas e que a escolha explícita do usuário permite salvá-las.
- Executar a suíte de testes, lint, build e testes das regras Firestore caso mudanças no contrato/documentos exijam validá-las.
- Fazer verificação visual em larguras mobile e desktop, além de uso por teclado e leitor de tela.

**Critério de saída:** todos os modos e ações funcionam, os dados antigos são recuperáveis e as verificações pertinentes passam.

## Riscos e proteções

- **Compatibilidade Firestore:** tornar `level` obrigatório no parser sem suportar documentos antigos pode impedir abrir fichas existentes. Implementar leitura compatível e preenchimento explícito antes de exigir o valor salvo.
- **Criação a partir de listas musculares:** esse fluxo também cria fichas. Não atribuir nível automaticamente com base nas listas; pedir uma escolha explícita.
- **Consistência dos filtros:** páginas com diferentes formatos atuais de seleção devem passar a usar o mesmo comportamento múltiplo e a mesma regra de combinação.
- **Tags agregadas:** a mesma região pode aparecer em diversas listas da ficha; remover duplicatas para exibição sem alterar a ficha armazenada.
- **Quantidade:** a contagem de uma ficha é a soma dos exercícios de suas listas, não a quantidade de listas.
- **Ações duplicadas:** cards e tabela devem compartilhar as mesmas operações para evitar uma visualização com comportamento diferente da outra.
- **Exclusão:** remover o botão de listagem sem remover o fluxo de exclusão já existente no editor.
- **Duração estimada:** permanece fora de escopo; não adicionar valores presumidos nem colunas vazias para essa ideia descartada.

## Critérios de aceitação

- `/listas-musculares`, `/fichas-prontas` e `/fichas` mostram os mesmos filtros, na mesma ordem: Grupo muscular, Nível, Busca e alternância Card/Tabela.
- O filtro de grupo permite múltiplas seleções e combina-se com nível e busca.
- Cards seguem o padrão visual de `/listas-musculares`, em grade de duas colunas quando houver espaço e sem tags no resumo do card.
- A tabela exibe Nome, Tags, Quantidade de exercícios e Nível, sem tempo estimado.
- Fichas personalizadas novas possuem nível escolhido pelo usuário; fichas antigas solicitam a escolha ao editar, sem default implícito.
- Em `/fichas-prontas`, “Usar ficha” está disponível dentro do modal de visualização, não nos cards.
- Em `/fichas`, “Usar”, separador vertical de 2 px, “Visualizar” e “Editar” ficam disponíveis em cards e tabela; visualizar abre modal somente leitura e editar navega para o editor.
- A listagem `/fichas` não oferece ação Excluir, e o fluxo de exclusão existente no editor permanece acessível.
- O tempo estimado não é introduzido em schema, cálculo, interface ou filtro.
