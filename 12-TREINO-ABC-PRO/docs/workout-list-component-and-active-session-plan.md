# Plano do Componente de Lista de Exercícios e da Refatoração da Sessão Ativa

## Objetivo

Criar um componente reutilizável de lista de exercícios, controlado por propriedades, para edição de fichas e execução de treinos. Padronizar seus três modos de apresentação, simplificar a navegação mobile e alinhar os termos da sessão ativa ao conceito do produto: um treino é uma lista de exercícios dentro de uma ficha.

This plan has been implemented in the current Web/PWA source. The implementation record and validation status are documented at the end of this file.

## Situação atual da implementação

- As rotas autenticadas estão declaradas em `src/routes.tsx`. O editor de fichas fica em `/fichas/:sheetId/editar`, e a execução ativa em `/treino-ativo`.
- `src/views/active-workout/index.tsx` apresenta as listas da ficha ativa como botões de navegação, agrupa os exercícios da lista atual por grupo muscular e exibe checkboxes e controles de carga/repetições. A conclusão é persistida por exercício e por lista.
- `completeWorkoutSession` conclui atualmente a lista selecionada, registra uma atividade com os nomes da ficha e da lista e avança para a próxima lista. A sessão ainda mantém a cópia da ficha e o progresso de suas listas.
- `src/schemas/fitness.schemas.ts` modela exercício com `sets`, `reps` e `weightKg`; lista com `title`, `muscleTags` e exercícios; e treino ativo com as listas da ficha, o índice da lista atual e o progresso de execução de cada lista.
- O schema atual permite até cinco listas por ficha e até vinte exercícios por lista. A interface proposta menciona quantidade de séries e campos de execução por série; a relação exata com o modelo existente precisa ser decidida antes da implementação.
- `src/components/layouts/firebase-page-layout.tsx` compartilha os links de navegação entre desktop e mobile. A navegação mobile atual tem cinco itens, incluindo links diretos para os dois catálogos.
- O editor em `src/views/workout-sheets/index.tsx` atualmente controla os campos de edição de listas e exercícios diretamente.

## Limites propostos para os componentes reutilizáveis

Criar uma família de componentes reutilizáveis em `src/components/workout-list/` (a nomenclatura final pode seguir as convenções do repositório):

 - `WorkoutList` recebe uma lista e um modo explícito: `edit`, `view` ou `training`.
 - `WorkoutExercise` é um componente filho focado na apresentação de um exercício conforme o modo selecionado.
 - As propriedades fornecem os dados da lista, as opções de tags musculares, os valores de execução por exercício, o estado de conclusão e callbacks tipados para edição, seleção de tags, exclusão e conclusão.
 - Persistência, navegação e coordenação da página permanecem fora dos componentes. O editor de fichas e a tela de treino ativo fornecem os dados e os handlers.
 - O comportamento é controlado por propriedades. O estado local deve se limitar à apresentação, como expandir ou recolher a lista e os detalhes do exercício; não duplicar estado de negócio persistido.
 - Preservar nomes acessíveis, controles de expansão operáveis pelo teclado, gerenciamento de foco na confirmação de exclusão e layouts responsivos.

### Cabeçalho e conteúdo da lista

- Usar um cabeçalho expansível com o nome da lista, um ícone de lista e um contêiner dedicado às ações na extremidade direita. Inicialmente, esse contêiner terá apenas o controle de expandir/recolher e servirá como ponto de extensão para ações futuras.
- No modo de treino, mostrar a quantidade de exercícios concluídos em relação ao total.
- Dentro da lista expandida, mostrar nome e tags de regiões musculares, seguidos pelos exercícios.
- Cada exercício terá controle de conclusão apenas no modo de treino, controle expansível dos detalhes em todos os modos e campos/ações correspondentes ao modo.
- Ao concluir um exercício no modo de treino, riscar seu nome e recolher automaticamente seus detalhes. Quando todos os exercícios da lista estiverem concluídos, riscar o nome da lista e recolhê-la.
- O recolhimento automático é apenas uma resposta inicial de apresentação, não um bloqueio: o usuário poderá expandir e recolher manualmente a lista ou os detalhes.

### Modos dos exercícios

| Modo | Controle de conclusão | Nome do exercício | Detalhes | Ações do exercício |
| --- | --- | --- | --- | --- |
| `training` | Checkbox e nome clicável alternam a conclusão | Riscado quando concluído | Expansível; valores de execução editáveis | Sem ação de exclusão |
| `view` | Oculto | Texto sem ação de conclusão | Expansível; valores somente leitura; região muscular abaixo | Sem ação de exclusão |
| `edit` | Oculto | Texto sem ação de conclusão | Expansível; séries planejadas, carga e repetições editáveis | Exclusão com diálogo de confirmação |

Nos modos `training` e `edit`, apresentar quantidade de séries, carga e repetições nessa ordem. Em telas estreitas, organizar os campos em uma grade de duas colunas sem alterar a ordem de leitura; em telas maiores, usar o espaço disponível de forma consistente. A apresentação de múltiplas séries de um exercício depende da decisão sobre os dados descrita adiante.

### Tags de regiões musculares

Exibir as tags de forma consistente em todos os modos. Os modos `training` e `view` só devem permitir selecionar tags se as regras do produto autorizarem explicitamente alterações nos metadados da sessão ou ficha; o modo `edit` permite editar as tags da ficha. Alterações feitas durante uma sessão não devem modificar silenciosamente a ficha de origem.

## Planejamento da navegação

- Manter quatro destinos principais no mobile: Início, Treino em andamento, Minhas fichas e Menu.
- Adicionar um popover acessível, exclusivo para mobile, com os destinos secundários, incluindo Fichas prontas e Listas musculares. Manter o acesso à conta/configurações no local atual, salvo alteração explícita de escopo.
- Preservar o comportamento e a visibilidade dos destinos existentes na navegação desktop; a exigência de quatro itens se aplica somente ao mobile.
- O item de treino ativo deve indicar indisponibilidade quando não houver sessão ativa, caso seja possível determinar esse estado sem criar consultas duplicadas ou custosas.
- Verificar operação do popover pelo teclado, fechamento com Escape, gerenciamento de foco, indicação da rota atual e posicionamento respeitando a área segura do dispositivo.

## Conceito e planejamento da página de sessão ativa

Usar terminologia explícita no código e nos textos da interface:

- **Ficha de treino**: estrutura planejada completa, composta por várias listas de exercícios.
- **Treino / lista de exercícios**: unidade que o usuário seleciona e conclui.
- **Ficha ativa**: cópia da ficha de origem associada à sessão atual.
- **Lista ativa**: lista de exercícios que está sendo realizada no momento.

Refatorar a página de treino ativo para:

1. Apresentar primeiro a lista de exercícios atual/ativa, usando o componente reutilizável no modo `training`.
2. Mostrar abaixo as demais listas da mesma ficha ativa, destacando a lista atual com uma borda e o texto “Em andamento”.
3. Manter a seleção de listas e preservar o progresso ao alternar entre elas.
4. Disponibilizar um link “Consultar ficha” para a ficha de origem. Definir se a consulta durante a sessão será somente leitura ou abrirá o editor normal; alterações não devem modificar silenciosamente a cópia da ficha ativa.
5. Concluir uma lista por vez e preservar o comportamento de histórico atual, salvo aprovação de um requisito diferente. Definir como representar conclusão parcial e conclusão sem exercícios marcados.
6. Preservar cancelamento, comunicação de erros de salvamento remoto, recuperação do progresso e restrições de uso online.

Manter `/treino-ativo` como rota canônica inicialmente, salvo se a análise de implementação demonstrar benefício concreto em criar outra rota. Se uma nova rota for aprovada, manter um redirecionamento da atual para preservar favoritos e links existentes. A terminologia escolhida deve diferenciar a ficha em andamento da lista de exercícios atualmente sendo realizada.

## Fases de implementação

### Fase 1 — Definir os contratos de produto e de dados

- Use `edit` as the only mode that can change a list title or muscle tags. `view` and `training` are read-only for those fields.
- Keep sets, repetitions, load, and completion at the exercise level; do not introduce per-set execution fields or schema changes. An exercise checkbox completes the exercise as a whole.
- Empty lists remain invalid under the existing schema.
- Keep one historical activity per completed list, the existing `${workout.title} - ${list.title}` title, and the existing completed/total exercise summary metrics.
- Marking every exercise complete only applies the visual completed styling and automatic collapse. The user must still press “Concluir lista” to persist the activity/check-in and advance. Manual completion remains available with partial progress or no checked exercises.
- “Consultar ficha” opens the editor for custom-sheet sources only. Editing changes the source and affects future snapshots; it does not mutate the active snapshot. Links for preset and muscle-list sources are deferred.
- Keep `/treino-ativo` canonical. Mobile navigation uses four primary controls with a secondary-destination popover. The active-workout link is not conditionally disabled because the layout has no shared active-workout state and must not add another query.

**Critério de saída:** decisions were confirmed before implementation; no schema or persistence contract was changed.

### Fase 2 — Criar os componentes reutilizáveis de apresentação

- Criar os componentes tipados de lista e exercício, com os modos `edit`, `view` e `training`.
- Implementar expansão/recolhimento de listas e exercícios, contadores de conclusão, nomes riscados, recolhimento automático com reabertura manual e layout responsivo dos campos.
- Usar o padrão de diálogo acessível existente para confirmar a exclusão de exercícios.
- Adicionar testes focados na visibilidade por modo, conclusão, recolhimento automático e reabertura, interação com tags, confirmação de exclusão e estrutura responsiva.

**Critério de saída:** componentes renderizados corretamente a partir das propriedades, sem dependências diretas de Firebase, repositórios, roteamento ou persistência da página.

### Fase 3 — Integrar ao editor de fichas

- Substituir a apresentação inline de listas e exercícios em `src/views/workout-sheets/index.tsx` pelo componente reutilizável no modo `edit`.
- Conectar valores controlados e callbacks ao estado de formulário, às validações, ao catálogo de exercícios e ao salvamento existentes.
- Preservar a ordenação de listas e exercícios, as validações atuais e as proteções contra exclusões indevidas.
- Criar ou ajustar testes do editor para alterações em listas, tags musculares, campos de exercícios e exclusão confirmada.

**Critério de saída:** editar e salvar fichas preserva os contratos e as validações existentes.

### Fase 4 — Integrar ao treino ativo

- Substituir o agrupamento atual de listas e a apresentação das linhas de exercício em `src/views/active-workout/index.tsx` pelo modo `training`.
- Manter persistência remota e reversão em caso de falha para conclusão e alterações dos valores de execução.
- Apresentar primeiro a lista ativa e depois as demais, com indicação clara da lista em andamento; preservar troca de listas e recuperação do progresso.
- Adicionar o link para a ficha de origem e o comportamento de navegação somente leitura/edição que for aprovado.
- Alterar conclusão da atividade e testes somente conforme o contrato aprovado para conclusão e histórico.

**Critério de saída:** conclusão de exercícios/listas, retomada de sessão, alternância de listas, cancelamento e registro no histórico continuam funcionando.

### Fase 5 — Ajustar navegação mobile e terminologia

- Atualizar a navegação mobile do layout para quatro controles principais e introduzir o popover com links secundários.
- Manter a navegação desktop e indicar a disponibilidade do destino de sessão ativa.
- Ajustar textos, nomes internos, nomes de testes e aliases de rota somente quando isso esclarecer a diferença entre ficha e lista.
- Se a rota de treino ativo mudar, criar e testar um redirecionamento de `/treino-ativo`.

**Critério de saída:** usuários mobile conseguem acessar todos os destinos existentes e a navegação desktop mantém seu comportamento.

### Fase 6 — Validar e documentar

- Executar testes focados dos componentes, editor de fichas, treino ativo, rotas e layout; depois, executar a suíte completa, lint, build de produção e testes das regras Firestore caso o schema ou o comportamento dos repositórios tenha mudado.
- Testar layouts mobile e desktop, navegação somente por teclado, nomes acessíveis para leitores de tela, reabertura após recolhimento automático, recuperação de sessão, bloqueio offline e falhas de gravação.
- Revisar regras Firestore e documentos existentes se a estrutura persistida ou a semântica de conclusão mudar. Definir migração ou compatibilidade explicitamente antes de publicar alterações de schema.
- Atualizar a documentação de acompanhamento do projeto com o que foi concluído, evidências de testes e impedimentos restantes.

## Riscos e proteções

- **Valores planejados e executados:** alterações feitas durante a sessão não devem sobrescrever os valores padrão da ficha. Manter separadas as substituições da sessão, salvo mudança explícita e aprovada no modelo de dados.
- **Dados de execução por série:** trocar conclusão por exercício por conclusão por série altera contratos do histórico e dos repositórios. Evitar uma representação apenas visual que perca resultados de séries individuais.
- **Integridade da cópia da sessão:** a ficha ativa é uma cópia da ficha no início da sessão. Editar a ficha de origem não deve alterar retroativamente a sessão ativa nem o histórico.
- **Recolhimento automático:** a conclusão pode recolher um painel, mas não deve impedir reabertura manual nem deixar a interface dessincronizada após falha de gravação remota.
- **Edição de tags durante a sessão:** esclarecer se a seleção é apenas apresentação ou alteração de dados; impedir mudanças acidentais na ficha salva.
- **Disponibilidade na navegação:** evitar que o shell global faça uma segunda consulta independente ao estado do treino ativo, sem uma fonte compartilhada já disponível.
- **Limites de dados:** não alterar silenciosamente os limites atuais (cinco listas por ficha, vinte exercícios por lista e até vinte séries por exercício) como parte da refatoração visual.
- **Semântica do histórico:** o histórico deve continuar representando uma execução concluída de lista de forma estável, não uma visão dinâmica de uma ficha editada posteriormente.

## Critérios de aceitação

- O mesmo componente reutilizável de lista/exercício oferece edição, visualização somente leitura e treino ativo por meio de propriedades tipadas explícitas.
- Cada modo exibe somente os controles aprovados, sem ações acidentais de conclusão ou exclusão em contextos de leitura.
- Estilos de conclusão e recolhimento automático de exercício/lista funcionam, permitindo ao usuário reabrir manualmente o conteúdo.
- O layout mobile apresenta quatro ações principais e um popover funcional com links secundários; os destinos continuam disponíveis no desktop.
- A página de sessão ativa diferencia a ficha da lista de exercícios e apresenta a lista ativa antes das demais.
- Persistência, comunicação de erros, recuperação de sessão, histórico e edição de fichas são preservados ou atualizados intencionalmente conforme decisões registradas na Fase 1.
- Testes pertinentes, lint, build e verificações aplicáveis das regras Firestore passam.

## Implementation record

- Added the reusable `WorkoutList` and exercise presentation component with explicit `edit`, `view`, and `training` modes. It supports controlled updates, read-only rendering, remote-confirmed execution callbacks, per-exercise/list counters, automatic visual collapse with manual reopening, accessible exercise-removal confirmation, and a responsive two-column-to-three-column field grid.
- Integrated `edit` mode into the custom-sheet form while retaining its React Hook Form/Zod validation, exercise catalog selection, limits, and source-only persistence.
- Integrated `training` mode for the active list and read-only `view` mode for remaining lists and catalog previews. The active list is shown first and marked “Em andamento”; custom-sheet sources link to the source editor without changing the active snapshot. Completion and history transactions remain in the existing repository/service.
- Reworked mobile navigation to four primary controls and an Escape-dismissible secondary-destination popover. Desktop navigation and account access remain unchanged.
- Added or adjusted focused tests for component modes, edit interactions and confirmation, responsive field order, completion/collapse/reopening, active-session behavior, source links, and mobile navigation.
- Validation is incomplete: editor diagnostics reported no TypeScript errors in affected source/test files. VS Code test discovery was pending and matched no test items; automated tests, lint, production build, Firestore emulator tests, and visual device checks were not run because terminal execution was denied. Do not treat the acceptance criteria as fully verified until those checks are run.
