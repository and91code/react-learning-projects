# Plano: Gestão de Exercícios

## Objetivo

Criar uma área autenticada para consultar o catálogo fixo da plataforma e gerenciar exercícios próprios. O usuário poderá criar, editar, copiar e excluir seus exercícios; exercícios prontos serão somente leitura, com a opção de copiá-los para o catálogo pessoal.

O schema compartilhado de exercício será enriquecido com todos os dados disponíveis no CSV. Exercícios prontos e pessoais serão selecionáveis ao montar fichas, apresentados juntos em ordem alfabética pelo nome.

## Decisões confirmadas

- A página terá duas abas: **Meus exercícios** e **Exercícios prontos**.
- Exercícios pessoais terão CRUD completo e serão associados ao usuário autenticado.
- Exercícios prontos serão somente leitura; a ação **Copiar** cria um registro independente em “Meus exercícios”, que poderá ser editado.
- A listagem não terá paginação. A visualização detalhada será em modal; criação e edição terão página própria.
- O schema comum de exercício incluirá todos os campos do CSV, além dos campos existentes usados pelas fichas.
- Tanto exercícios prontos quanto pessoais estarão disponíveis no seletor usado para adicionar exercícios às fichas.
- Os exercícios do seletor serão combinados e apresentados em ordem alfabética pelo nome.
- Dados persistidos antes da ampliação do schema devem continuar legíveis. O parse compatível preencherá campos ausentes com seus valores padrão; `difficulty` ficará vazio até o usuário defini-lo.
- A página será adicionada à navegação desktop logo após **Listas musculares** e à lista de destinos secundários do menu mobile.

## Situação atual

- `ExerciseSchema`, em `src/schemas/fitness.schemas.ts`, possui `id`, `name`, `muscleGroup`, `sets`, `reps`, `weightKg` e `notes`.
- The CSV `catalogo_exercicios_musculacao.csv` contains `id`, `name`, `primaryMuscleTag`, `secondaryMuscleTags`, `difficulty`, `equipment`, `sets`, `reps`, `weightKg`, `defaultRestSeconds`, `mechanicType`, and `instructions`.
- `src/data/exercise-catalog.ts` parses and validates the CSV as the local fixed catalog. Selecting an exercise copies its canonical prescription fields into the workout list.
- O editor de ficha persiste os exercícios como parte das listas em `workout_sheets`. Não existe atualmente coleção CRUD de exercícios pessoais.
- As rotas autenticadas ficam em `src/routes.tsx`. A navegação desktop e mobile é mantida por `src/components/layouts/firebase-page-layout.tsx`.
- As regras Firestore restringem dados privados pelo proprietário. Uma nova coleção de exercícios pessoais deverá seguir o mesmo modelo de autorização.

## Modelo de dados e compatibilidade

### Schema compartilhado

Expandir o schema/tipo compartilhado de exercício para representar os campos existentes e os dados do CSV:

- Identidade e dados existentes: `id`, `name`, `muscleGroup`, `sets`, `reps`, `weightKg`, `notes`.
- Exercise metadata: `primaryMuscleTag`, `secondaryMuscleTags`, `difficulty`, `equipment`, `defaultRestSeconds`, `mechanicType`, and `instructions`.
- Propriedade do exercício pessoal: identificador do usuário proprietário no registro salvo em sua coleção.

`sets`, `reps`, and `weightKg` are the exercise's single canonical prescription. Selecting an exercise copies its complete data into the workout list as an independent snapshot. Editing a snapshot changes only that sheet; editing the personal exercise changes only its catalog record.

O CSV continua sendo a fonte dos exercícios prontos. Sua leitura deverá normalizar cada linha para o formato compartilhado usado pela interface e pelos consumidores, sem exigir gravação ou cópia de registros fixos no Firestore.

### Exercícios antigos

- Criar uma fronteira de leitura/parse compatível com documentos existentes que contenham apenas os campos anteriores.
- For legacy documents, `sets`, `reps`, and `weightKg` take precedence. If one is missing, use its legacy counterpart `defaultSets`, `defaultReps`, or `suggestedWeightKg`; remove those legacy aliases from normalized output.
- Para campos ausentes sem valor equivalente, preencher com defaults definidos explicitamente pelo schema: por exemplo, lista vazia para músculos secundários e texto vazio para campos textuais.
- Campos categóricos sem valor neutro, incluindo `difficulty` e `mechanicType`, devem permanecer sem seleção/valor até que o usuário os preencha; não inferir nível ou mecânica.
- A compatibilidade não deve tornar válidos novos registros incompletos: formulários de criação/edição devem validar os campos exigidos para um exercício completo.
- Preservar campos antigos como `notes`; não substituir instruções do catálogo ou texto existente sem decisão explícita.

### Persistência dos exercícios pessoais

- Criar um repositório tipado para operações CRUD dos exercícios do usuário, isolando Firestore das páginas.
- Usar uma coleção privada de exercícios pessoais com `userId` no documento, seguindo a convenção das coleções particulares do app.
- Validar todas as leituras e gravações com o schema compartilhado.
- Garantir que consultas listem somente os exercícios do usuário autenticado e que criar, atualizar e excluir validem propriedade.
- Atualizar regras Firestore para permitir acesso apenas ao proprietário e adicionar testes de regras para isolamento entre usuários.
- Ao copiar exercício pronto, gerar uma identidade própria para o novo registro e associá-lo ao usuário. Alterações posteriores no exercício pessoal não devem alterar o CSV nem outros registros.

## Experiência da página

### Rota e estrutura

- Criar uma rota autenticada de listagem de exercícios, por exemplo, `/exercicios`.
- Criar rotas próprias para criar e editar, por exemplo, `/exercicios/novo` e `/exercicios/:exerciseId/editar`.
- A página de listagem terá abas acessíveis:
  - **Meus exercícios**: exercícios pessoais do usuário autenticado.
  - **Exercícios prontos**: catálogo fixo local da plataforma.
- Cada aba apresenta uma listagem completa, sem paginação. Estados de carregamento, erro e lista vazia devem ser explícitos.
- Manter o estado da aba ao abrir/fechar o modal de visualização, sem perder a lista atual.

### Listagem e visualização

- Cada item oferece uma ação para abrir um modal somente leitura com os dados do exercício.
- No catálogo fixo, o modal mostra todos os campos disponíveis, incluindo instruções e a prescrição canônica.
- Em “Meus exercícios”, o modal mostra os dados salvos pelo usuário.
- Os exercícios prontos não podem ser editados ou excluídos diretamente.
- Não adicionar filtros ou ordenações à página além dos especificados neste plano; a ordenação alfabética definida aplica-se ao seletor de exercícios das fichas.

### CRUD de “Meus exercícios”

- A aba apresenta a ação para criar um exercício e ações para visualizar, editar, copiar e excluir exercícios pessoais, conforme aplicável.
- A criação e a edição usam uma página própria, com campos para o schema completo e validações correspondentes.
- A exclusão deve seguir o padrão de confirmação existente para ações destrutivas e comunicar falhas de persistência.
- A ação **Copiar** de um exercício pronto cria um novo registro pessoal com os metadados e a prescrição do catálogo; o exercício copiado passa a usar uma identidade própria.
- O usuário pode editar os campos copiados sem afetar a fonte fixa.
- Após criar, copiar, editar ou excluir, atualizar a lista visível e comunicar sucesso ou erro sem simular gravação bem-sucedida.

## Integração ao seletor das fichas

- Atualizar o seletor existente no editor de fichas para carregar exercícios pessoais do usuário autenticado e combiná-los aos exercícios prontos do CSV.
- Manter ambos distinguíveis na apresentação, para que o usuário saiba se está escolhendo um exercício pronto ou pessoal.
- Ordenar o resultado combinado alfabeticamente pelo nome, com comparação apropriada para português.
- Respeitar filtros por região muscular e prevenção de duplicatas já presentes no seletor, ajustando o tipo de origem quando necessário.
- Ao adicionar um exercício, copiar todos os campos do exercício para a ficha como snapshot editável.
- Futuras edições ou exclusões do exercício pessoal do catálogo não devem alterar retroativamente fichas já salvas nem sessões ativas; edits to the snapshot remain confined to that sheet.
- Tratar falhas ao carregar exercícios pessoais explicitamente. Não apresentar uma lista incompleta como se fosse o catálogo combinado completo.

## Navegação

- Adicionar **Exercícios** à navegação desktop imediatamente após **Listas musculares**.
- Adicionar **Exercícios** como destino secundário no menu mobile oculto; não substituir os quatro controles principais da navegação mobile.
- Garantir indicação da rota ativa, operação por teclado, acessibilidade do menu e fechamento conforme o padrão atual de navegação mobile.

## Fases de implementação

### Fase 1 — Definir e ampliar o contrato compartilhado

- Mapear todos os campos do CSV para o schema compartilhado, com `sets`, `reps`, and `weightKg` as the single prescription.
- Definir o parse compatível de documentos antigos; `difficulty` e `mechanicType` permanecem sem valor quando não houver dado legado equivalente.
- Atualizar tipos inferidos, validadores e fixtures.
- Adaptar a leitura do CSV para normalizar seus dados no contrato compartilhado.
- Atualizar testes do parser CSV e dos schemas para campos válidos, valores legados conflitantes e dados antigos incompletos.

**Critério de saída:** CSV e registros antigos são lidos pelo contrato compartilhado sem perder dados nem inventar valores categóricos.

### Fase 2 — Criar persistência e autorização de exercícios pessoais

- Implementar operações tipadas para listar, criar, atualizar e excluir exercícios pessoais.
- Aplicar validação do usuário proprietário em todas as operações.
- Adicionar regras Firestore de acesso privado e testes no emulador para proprietário e acesso negado a terceiros.
- Testar IDs novos ao copiar, limites de propriedade e tratamento de documentos malformados.

**Critério de saída:** CRUD privado persiste corretamente e não permite acesso cruzado entre usuários.

### Fase 3 — Construir as telas do catálogo

- Criar a página com abas “Meus exercícios” e “Exercícios prontos”.
- Implementar listagem sem paginação, estados de carregamento/erro/vazio e modal de visualização somente leitura.
- Implementar formulários de criação e edição em rotas próprias para o schema completo.
- Implementar cópia de exercício pronto para o usuário e exclusão confirmada de exercício pessoal.
- Testar cada operação, estados da interface e regras de somente leitura do catálogo fixo.

**Critério de saída:** o usuário navega pelo catálogo fixo e gerencia seus exercícios sem alterar os registros prontos.

### Fase 4 — Integrar o seletor das fichas

- Combinar catálogo local e exercícios pessoais do usuário em uma fonte de seleção.
- Apresentar os resultados por ordem alfabética do nome e identificar a origem.
- Conservar filtro por região e regras de não adicionar duplicados já selecionados.
- Copy each selected exercise's canonical fields into the editable sheet snapshot.
- Adicionar testes para ordenação, mistura das fontes, erros de carregamento e snapshot ao adicionar.

**Critério de saída:** todos os exercícios prontos e pessoais podem ser selecionados e usados em fichas como snapshots independentes.

### Fase 5 — Integrar navegação

- Adicionar a rota e o link desktop após “Listas musculares”.
- Adicionar o item ao menu mobile secundário e verificar posicionamento, foco, estado ativo e fechamento.
- Testar proteção da rota para usuário autenticado e redirecionamentos existentes.

**Critério de saída:** a nova área é acessível nas navegações desktop e mobile sem alterar os destinos principais.

### Fase 6 — Compatibilidade e validação final

- Verificar leitura e renderização de fichas/sessões antigas com campos ausentes.
- Verificar que exercícios copiados e adicionados a fichas são snapshots independentes do catálogo.
- Testar CRUD, carregamento remoto, falhas de rede e regras de acesso.
- Executar testes direcionados, suíte completa, lint, build e regras Firestore.
- Atualizar a documentação de acompanhamento com decisões, validações e limitações.

**Critério de saída:** a ampliação do schema não interrompe dados existentes, e as operações e integrações passam nas verificações aplicáveis.

## Testes necessários

- Parser CSV validates all fields and maps the canonical prescription directly into the shared schema.
- Dados antigos contendo apenas `id`, nome, grupo muscular, séries, repetições, carga e observações continuam legíveis.
- Legacy default aliases are used only when their canonical field is absent; canonical values win when both are present.
- Criar, editar, copiar e excluir um exercício pessoal atualiza a persistência e a interface.
- Copiar mantém dados do exercício fixo, cria ID distinto e não permite mutação do catálogo fixo.
- Regras Firestore permitem operações do proprietário e negam leitura/escrita por outros usuários.
- As duas abas mostram os dados corretos; visualização é somente leitura; formulários de criação/edição incluem todos os campos.
- O seletor combina registros pessoais e fixos, ordena alfabeticamente por nome e informa a origem.
- Adding an exercise copies its canonical fields into an editable, independent sheet snapshot.
- Falhas ao consultar, salvar ou excluir são apresentadas claramente e não produzem mensagens de sucesso.
- Links da navegação aparecem nos locais previstos em desktop e mobile.

## Riscos e proteções

- **Compatibilidade de schema:** exercícios existem embutidos em fichas, catálogos e sessões ativas. Tornar campos novos imediatamente obrigatórios pode quebrar a leitura desses documentos; usar uma fronteira compatível de parse e exigir completude apenas nas gravações novas/editadas.
- **Legacy duplicate prescription fields:** normalize to `sets`, `reps`, and `weightKg`; when conflicting legacy values exist, canonical values take precedence and aliases are fallback-only.
- **Dados categóricos ausentes:** não atribuir dificuldade ou mecânica a registros antigos sem evidência; manter sem valor até edição.
- **Propriedade:** filtrar por usuário no repositório não basta; regras Firestore também devem impor propriedade.
- **Snapshot de ficha e sessão:** editar ou excluir um exercício pessoal não pode alterar automaticamente fichas ou sessões já salvas que receberam uma cópia dos seus dados.
- **Falha parcial do catálogo combinado:** se a fonte pessoal falhar ao carregar, avisar o usuário; não ocultar o problema exibindo apenas exercícios prontos como se nada faltasse.
- **IDs do catálogo e do usuário:** cópias devem ter identidade própria para evitar colisões e manter a fonte fixa imutável.

## Critérios de aceitação

- Existe uma página autenticada de exercícios com abas “Meus exercícios” e “Exercícios prontos”.
- “Meus exercícios” permite criar, visualizar, editar, copiar e excluir registros próprios com todos os campos do schema compartilhado.
- “Exercícios prontos” permite visualizar todos os dados do CSV, sem edição direta, e copiá-los para “Meus exercícios”.
- The shared schema uses one canonical prescription trio and remains compatible with existing documents through read-time normalization; missing difficulty is not inferred.
- Exercícios pessoais e prontos aparecem juntos no seletor de fichas em ordem alfabética pelo nome e podem ser usados em novas fichas.
- Fichas e sessões já salvas permanecem snapshots e não mudam quando o catálogo pessoal é editado ou excluído.
- A página está disponível após “Listas musculares” na navegação desktop e no menu secundário mobile.
- CRUD, autorização, acessibilidade, estados de erro e compatibilidade passam pelos testes e verificações pertinentes.
