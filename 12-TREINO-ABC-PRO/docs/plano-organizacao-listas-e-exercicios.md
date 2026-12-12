# Plano: Organização de Listas e Exercícios

## Objetivo

Permitir que o usuário defina a ordem dos exercícios dentro de cada lista e a ordem das listas dentro de uma ficha. A ordem escolhida deve ser fácil de alterar, permanecer salva após sair e voltar à aplicação e ser respeitada quando uma ficha for usada para iniciar um treino.

## Escopo

Este plano cobre:

- Reordenar exercícios dentro de uma lista durante a edição de uma ficha.
- Reordenar listas dentro de uma ficha durante a edição.
- Exibir e executar os itens na ordem salva.
- Preservar a ordem da cópia da ficha associada a um treino já iniciado.

Não cobre ordenar fichas na tela “Minhas fichas”, ordenar exercícios do catálogo, nem mudar a lógica que determina qual lista será iniciada ou concluída.

## Situação atual e contratos a preservar

- As listas de uma ficha são mantidas em `WorkoutSheet.lists`, e os exercícios de cada lista em `WorkoutList.exercises`, ambos como arrays. A ordem dos arrays será a fonte de verdade; não é necessário introduzir campos numéricos de ordenação neste plano.
- O editor de ficha usa `useFieldArray` para os exercícios, e recebe callbacks para remover e atualizar itens. A integração existente do componente reutilizável de lista está em `src/views/workout-sheets/index.tsx`.
- A atualização de ficha salva o campo `lists` pelo repositório `src/repositories/workout-sheet.repository.ts`.
- A ficha ativa contém sua própria cópia de `lists`. A execução usa `currentListIndex`, e o progresso por lista é identificado por `list.id`, não pela posição do item.
- A reordenação não pode recriar IDs, alterar valores dos exercícios, descartar progresso de formulário ou modificar a ficha ativa de uma sessão já iniciada.

## Experiência proposta

### Controles para reorganizar

- Disponibilizar controles explícitos “Mover para cima” e “Mover para baixo” para cada exercício e cada lista.
- Desabilitar “Mover para cima” no primeiro item e “Mover para baixo” no último.
- Informar a posição atual e a quantidade total de itens na descrição acessível do controle, por exemplo: “Mover Supino Reto para cima, posição 2 de 5”.
- Após uma movimentação, manter o foco no controle correspondente ao item movido e anunciar a nova posição com uma região `aria-live`.
- A movimentação deve afetar somente o nível selecionado: mover uma lista não altera a ordem de seus exercícios; mover um exercício não altera as listas.

Os controles por botão são o comportamento obrigatório do MVP, por serem previsíveis em toque, teclado e leitor de tela. Arrastar e soltar pode ser avaliado como melhoria posterior, mas não deve ser a única forma de reordenar.

### Localização na interface

- No modo de edição de ficha, cada lista pode ser movida entre as demais listas da ficha.
- Dentro de cada lista no modo de edição, cada exercício pode ser movido entre os exercícios da mesma lista.
- Não exibir controles de reordenação nos modos de visualização nem durante o treino ativo. A ordem da sessão é uma cópia da ordem no momento de ativação.
- A reordenação deve ser fácil de descobrir e não pode competir visualmente com ações de exclusão ou edição dos itens.

### Persistência e feedback

- Atualizar o estado do formulário com a nova ordem imediatamente, usando os mecanismos controlados já existentes.
- Preservar o fluxo atual de salvar a ficha. A nova ordem só se torna persistente quando o usuário salva as alterações, conforme o comportamento existente do editor.
- Se a ficha não puder ser salva, exibir o erro pelo padrão atual e manter a ordem editada no formulário, sem apresentar uma confirmação enganosa de persistência.
- A ordem deve ser salva no próprio array `lists` e no array `exercises`; não adicionar índices ou campos `position` redundantes sem necessidade demonstrada.

## Fases de implementação

### Fase 1 — Definir interação e comportamento

- Confirmar os rótulos e a posição dos controles no componente de lista e nos itens de exercício.
- Confirmar se a reordenação será aplicada imediatamente ao formulário e persistida somente no botão de salvar. Este plano recomenda seguir o fluxo de salvamento existente.
- Confirmar que mover itens é permitido somente no editor de fichas, sem reordenar a lista da sessão ativa.

**Critério de saída:** comportamento de edição aprovado sem alterar os contratos existentes de ficha ou sessão.

### Fase 2 — Reordenar exercícios

- Estender a API tipada do componente de lista para receber ações de mover exercício para cima/baixo ou uma callback de movimentação com identidade e destino.
- Usar as operações já fornecidas por `useFieldArray` (`move`) no editor, evitando mutação direta dos arrays.
- Manter os IDs e os dados de cada exercício juntos ao mover; atualizar erros/validação de forma que continuem associados ao exercício correto.
- Desabilitar os controles nos limites da lista e preservar o item focado após a movimentação.

**Critério de saída:** exercícios podem ser reordenados por mouse, toque e teclado, e o formulário mantém os valores corretos.

### Fase 3 — Reordenar listas

- Adicionar controles de movimentação ao cabeçalho de cada lista no editor.
- Utilizar a operação `move` do `useFieldArray` correspondente às listas, preservando integralmente os exercícios e os campos de cada lista.
- Respeitar o limite atual de listas e desabilitar controles de movimento nas extremidades.
- Garantir que o foco permaneça no cabeçalho/controle da mesma lista após sua movimentação.

**Critério de saída:** listas podem ser movidas sem alterar seus IDs, conteúdo interno ou valores editados.

### Fase 4 — Salvar e consumir a ordem

- Confirmar que o payload de atualização envia os arrays na ordem atual do formulário.
- Verificar leitura, edição posterior, visualização e ativação de ficha para confirmar que a ordem salva é a ordem renderizada.
- Verificar que uma sessão ativa existente não muda quando a ficha de origem é reordenada depois da ativação.
- Verificar que o progresso por lista continua associado ao `list.id` após alternar entre listas.

**Critério de saída:** ordem sobrevive ao ciclo de salvar e recarregar e não causa regressão na sessão ativa ou no histórico.

### Fase 5 — Acessibilidade e validação

- Testar uso por teclado, toque, leitor de tela, foco após movimento e anúncio da nova posição.
- Testar movimentação do primeiro, último e único item.
- Testar movimentações consecutivas, salvar/cancelar, validações presentes no formulário, criação/exclusão e edição da ficha.
- Executar testes direcionados, suíte completa, lint e build de produção.

**Critério de saída:** interações acessíveis e regressões relevantes cobertas por testes automatizados e verificações do projeto.

## Testes necessários

- Mover um exercício para cima e para baixo atualiza a ordem sem alterar seus dados ou ID.
- Mover uma lista para cima e para baixo preserva sua lista de exercícios e seus IDs.
- Os controles de limite ficam desabilitados no primeiro/último item; item único não pode ser movido.
- Valores inválidos ou erros de formulário permanecem associados ao exercício correto depois de reordenar.
- Salvar e carregar uma ficha mantém as duas ordens.
- Cancelar ou sair sem salvar segue o comportamento de descarte já existente.
- Ativar uma ficha usa a ordem atual salva.
- Reordenar a ficha de origem não altera uma sessão já ativa.
- O progresso de execução continua associado à identidade da lista depois de trocar de lista.
- O foco e o anúncio acessível refletem a nova posição após cada movimento.

## Riscos e proteções

- **Índices como identidade:** índices mudam com a reordenação; callbacks e progresso devem usar IDs estáveis sempre que possível.
- **Estado do formulário:** reordenar por mutação pode separar valores, erros ou estado de dirty dos itens. Usar `useFieldArray.move`.
- **Cópia ativa:** uma sessão iniciada representa um snapshot; não sincronizar reordenação da ficha de origem para ela.
- **Ordem implícita:** arrays precisam manter sua ordem em todas as transformações, validações, cópias e serializações. Não ordenar por nome, data ou ID em etapas intermediárias.
- **Acessibilidade:** arrastar e soltar sozinho exclui usuários de teclado e pode ser difícil em mobile. Controles “Mover para cima/baixo” permanecem disponíveis mesmo que drag-and-drop seja adicionado no futuro.

## Critérios de aceitação

- O usuário consegue reordenar listas e exercícios separadamente na edição da ficha.
- Os controles funcionam em desktop e mobile e são acessíveis sem arrastar e soltar.
- Salvar e reabrir a ficha preserva a ordem dos dois níveis.
- A ordem salva é respeitada na visualização e ao iniciar uma nova sessão.
- Uma sessão já ativa conserva seu snapshot e progresso, mesmo após a ficha de origem ser reordenada.
- IDs, dados dos itens, validações e estados de edição não se perdem durante movimentos.
