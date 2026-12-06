# Briefing Técnico, Modelagem de Dados e Arquitetura — App Fitness PWA

## 1. Visão Geral e Premissas de Produto

Aplicação web progressiva (**PWA**) _mobile-first_ voltada para gestão flexível de treinos de musculação, monitoramento de cardio e registro de atividades físicas avulsas, unificados por um sistema automático de constância (**Check-in Diário**).

### Pilares Arquiteturais Definidos

1. **Isolamento Total entre Origem e Execução (`active_workouts`):**
   - Fichas Personalizadas (`workout_sheets`), Fichas Prontas (`preset_sheets`) e Listas por Região (`muscle_lists`) funcionam estritamente como **templates de origem**.
   - Ao acionar _"Usar essa ficha"_, o sistema realiza uma cópia profunda (_snapshot_) para uma coleção dedicada (`active_workouts`). Qualquer alteração de carga, repetição ou ordem feita durante o uso reflete apenas no treino em andamento, **preservando intacta a ficha original**.
2. **Persistência Online da Sessão em Execução:**
   - A aplicação autenticada exige conexão com a internet. Ao perder a conexão, bloqueia o conteúdo do app e exibe uma notificação Sonner; login e configuração de perfil continuam acessíveis.
   - Progresso de execução é persistido em `active_workouts/{userId}` por transações Firestore confirmadas pelo servidor. Não armazenar progresso em `localStorage`/IndexedDB nem enfileirar gravações offline. Após reconectar, o progresso pode ser recuperado do Firestore.
3. **Check-in Diário Automático e Inteligente:**
   - A conclusão de qualquer atividade (Musculação, Cardio ou Avulsa) gera/atualiza automaticamente **1 único registro de check-in** para aquela data (`YYYY-MM-DD`).
   - Inclui acompanhamento de **Meta Semanal configurável**, **Ofensiva (Streak)**, **Total de dias ativos no mês**, **Média semanal** e **diferenciação visual por cor/indicador** no calendário conforme o tipo de treino realizado.
4. **Registro Unificado de Cardio e Atividade Avulsa:**
   - Fluxo direto de registro com seletor dinâmico de categoria (`Corrida`, `Bike` ou `Atividade Avulsa`), exibindo apenas os campos pertinentes à modalidade escolhida.

---

## 2. Modelagem de Dados (Firestore + Contratos Zod)

### 2.1. Coleções no Firestore

| Coleção / Caminho                      | Tipo de Acesso     | Propósito                                                                                                        |
| :------------------------------------- | :----------------- | :--------------------------------------------------------------------------------------------------------------- |
| `users/{userId}`                       | Privado (`userId`) | Dados de perfil, foto, e configurações (ex: `weeklyGoal`: meta de dias na semana).                               |
| `workout_sheets/{sheetId}`             | Privado (`userId`) | Catálogo pessoal do usuário (máx. 5 fichas; até 5 listas por ficha; até 20 exercícios por lista).                |
| `preset_sheets/{presetId}`             | Público (Leitura)  | Catálogo curado de fichas prontas categorizadas por nível (`BAIXO`, `MEDIO`, `ALTO`) e tags musculares.          |
| `muscle_lists/{listId}`                | Público (Leitura)  | Catálogo de listas isoladas por região muscular com descrição anatômica e nível.                                 |
| `active_workouts/{userId}`             | Privado (`userId`) | **Tabela dedicada ao Treino em Andamento.** Recebe o _snapshot_ da ficha/listas escolhidas sem alterar a origem. |
| `activity_logs/{logId}`                | Privado (`userId`) | Histórico imutável de todas as atividades concluídas (Musculação, Cardio, Avulsa) com timestamp exato.           |
| `daily_checkins/{userId}_{YYYY-MM-DD}` | Privado (`userId`) | Documento agregado do dia para renderização instantânea do calendário e cálculo de métricas.                     |

---

### 2.2. Schemas de Validação (`src/schemas/fitness.schemas.ts`)

```typescript
import { z } from "zod";

// --- Enums Base ---
export const MuscleGroupEnum = z.enum([
  "PEITO",
  "COSTAS",
  "OMBROS",
  "BICEPS",
  "TRICEPS",
  "QUADRICEPS",
  "POSTERIOR",
  "GLUTEOS",
  "PANTURRILHA",
  "ABDOMEN",
  "FULL_BODY",
]);

export const DifficultyEnum = z.enum(["BAIXO", "MEDIO", "ALTO"]);

export const ActivityTypeEnum = z.enum(["MUSCULACAO", "CARDIO", "AVULSA"]);

// --- Perfil do Usuário ---
export const UserProfileSchema = z.object({
  uid: z.string(),
  name: z.string().min(1),
  email: z.string().email(),
  photoURL: z.string().url().optional().nullable(),
  weeklyGoal: z.number().int().min(1).max(7).default(4), // Meta semanal de check-ins
  createdAt: z.string().datetime(),
});

// --- Exercício & Lista de Treino ---
export const ExerciseSchema = z.object({
  id: z.string(),
  name: z.string().min(2, "O nome do exercício é obrigatório"),
  muscleGroup: MuscleGroupEnum,
  sets: z.number().int().min(1, "Mínimo 1 série").max(20),
  reps: z.string().min(1, "Informe as repetições (ex: 10-12)"),
  weightKg: z.number().min(0, "Carga não pode ser negativa").default(0),
  notes: z.string().max(200).optional(),
});

export const WorkoutListSchema = z.object({
  id: z.string(),
  title: z.string().min(1, "Ex: Treino A"),
  muscleTags: z
    .array(MuscleGroupEnum)
    .min(1, "Selecione ao menos uma região muscular"),
  exercises: z
    .array(ExerciseSchema)
    .min(1, "Adicione ao menos 1 exercício")
    .max(20, "Limite máximo de 20 exercícios por lista"),
});

// --- Ficha Personalizada (Origem) ---
export const WorkoutSheetSchema = z.object({
  id: z.string().optional(),
  userId: z.string(),
  title: z.string().min(3, "Título deve ter pelo menos 3 caracteres"),
  description: z.string().max(300).optional(),
  lists: z
    .array(WorkoutListSchema)
    .min(1, "A ficha precisa ter ao menos 1 lista")
    .max(5, "Limite máximo de 5 listas por ficha"),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// --- Ficha Pronta & Lista por Região (Catálogos) ---
export const PresetSheetSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  level: DifficultyEnum,
  muscleTags: z.array(MuscleGroupEnum),
  lists: z.array(WorkoutListSchema).max(5),
});

export const MuscleListCatalogSchema = z.object({
  id: z.string(),
  title: z.string(),
  muscleGroup: MuscleGroupEnum,
  description: z.string(), // Descrição detalhada sobre o foco da lista
  level: DifficultyEnum,
  muscleTags: z.array(MuscleGroupEnum),
  exercises: z.array(ExerciseSchema).max(20),
});

// --- Treino em Andamento (Tabela Dedicada - Desacoplada da Origem) ---
export const ExerciseExecutionOverrideSchema = z.object({
  weightKg: z.number().min(0),
  reps: z.string().min(1),
});

export const ListExecutionProgressSchema = z.object({
  completedExerciseIds: z.array(z.string()),
  sessionOverrides: z.record(z.string(), ExerciseExecutionOverrideSchema),
  startedAt: z.string().datetime(),
});

export const ActiveWorkoutSchema = z.object({
  userId: z.string(),
  sourceType: z.enum(["CUSTOM_SHEET", "PRESET_SHEET", "MUSCLE_LIST_SELECTION"]),
  sourceId: z.string().optional(), // Referência apenas informativa
  title: z.string(),
  lists: z.array(WorkoutListSchema).max(5), // Cópia independente dos dados
  currentListIndex: z.number().int().min(0).default(0), // Controla qual lista (A, B, C...) é a da vez
  executionProgress: z.record(z.string(), ListExecutionProgressSchema).default({}),
  activatedAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// --- Formulário Unificado de Registro (Cardio e Atividade Avulsa) ---
export const QuickActivityFormSchema = z
  .object({
    category: z.enum(["CORRIDA", "BIKE", "AVULSA"]),
    title: z.string().optional(), // Obrigatório quando category === 'AVULSA'
    executedAt: z.string().min(1, "Data e hora são obrigatórias"),
    durationMinutes: z.coerce.number().min(1, "Informe a duração em minutos"),
    calories: z.coerce.number().min(0).optional(),
    // Campos específicos de Cardio
    distanceKm: z.coerce.number().min(0).optional(),
    avgHeartRate: z.coerce.number().int().min(40).max(240).optional(),
    steps: z.coerce.number().int().min(0).optional(),
    // Campo específico de Avulsa
    notes: z.string().max(250).optional(),
  })
  .refine(
    (data) => {
      if (data.category === "AVULSA") {
        return Boolean(data.title && data.title.trim().length >= 2);
      }
      return true;
    },
    {
      message: "Informe o nome da atividade (ex: Futebol, Natação)",
      path: ["title"],
    },
  );

// --- Registro Histórico (activity_logs) & Check-in Diário (daily_checkins) ---
export const ActivityLogSchema = z.object({
  id: z.string().optional(),
  userId: z.string(),
  type: ActivityTypeEnum,
  title: z.string(),
  executedAt: z.string().datetime(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  summaryMetrics: z.record(z.string(), z.union([z.string(), z.number()])), // Ex: { CargaTotal: '4200kg' } ou { Distancia: '5km', Pace: '5:20' }
});

export const DailyCheckinSchema = z.object({
  id: z.string(), // Formato: {userId}_{YYYY-MM-DD}
  userId: z.string(),
  dateKey: z.string(),
  activitiesCount: z.number().int().min(1),
  activityTypes: z.array(ActivityTypeEnum), // Permite colorir o calendário por tipo
  lastUpdatedAt: z.string().datetime(),
});

// Tipos Inferidos
export type UserProfile = z.infer<typeof UserProfileSchema>;
export type Exercise = z.infer<typeof ExerciseSchema>;
export type WorkoutList = z.infer<typeof WorkoutListSchema>;
export type WorkoutSheet = z.infer<typeof WorkoutSheetSchema>;
export type PresetSheet = z.infer<typeof PresetSheetSchema>;
export type MuscleListCatalog = z.infer<typeof MuscleListCatalogSchema>;
export type ExerciseExecutionOverride = z.infer<
  typeof ExerciseExecutionOverrideSchema
>;
export type ListExecutionProgress = z.infer<
  typeof ListExecutionProgressSchema
>;
export type ActiveWorkout = z.infer<typeof ActiveWorkoutSchema>;
export type QuickActivityForm = z.infer<typeof QuickActivityFormSchema>;
export type ActivityLog = z.infer<typeof ActivityLogSchema>;
export type DailyCheckin = z.infer<typeof DailyCheckinSchema>;
```

---

## 3. Experiência do Usuário (UX) e Fluxo de Telas

### 3.1. Tela de Login (`/login`)

- **Validação Automática de Sessão:** Ao abrir o PWA, exibe um estado de carregamento neutro enquanto o Firebase Auth verifica o token persistido no `localStorage`.
- **Sessão Válida:** Busca os dados em `users/{uid}`, popula a store Zustand e redireciona automaticamente para `/`.
- **Sessão Expirada ou Inexistente:** Exibe a mensagem `"Realize login para iniciar"` acompanhada do botão **"Entrar com Google"**.

---

### 3.2. Dashboard / Home (`/`) — Layout Estruturado

A tela principal organiza as informações por prioridade de ação diária:

1. **Barra Superior & Ações Rápidas:**
   - Saudação ao usuário + botões rápidos **"+ Registrar Cardio / Avulsa"** e **"Minhas Fichas"**.
2. **Card Hero — Treino em Andamento:**
   - Lê diretamente da coleção `active_workouts/{userId}`.
   - Exibe o nome da ficha ativa, as tags musculares da lista atual (ex: _Treino A — Peito e Tríceps_) e o botão primário **"Continuar / Iniciar Treino"**.
   - Exibe o progresso da lista atual consultando `executionProgress` no documento remoto.
3. **Seção Central (Grid Responsivo: Calendário + Blocos de Métricas ao Lado):**
   - **Coluna Esquerda (Calendário de Check-ins):**
     - Calendário mensal interativo.
     - Dias com check-in recebem cor de destaque e pequenos indicadores de cor baseados em `activityTypes` (ex: Laranja = Musculação, Azul = Cardio, Verde = Avulsa).
     - **Clique no dia:** Abre um `Dialog` listando todas as atividades feitas naquela data ordenadas por horário (`executedAt`), exibindo suas métricas resumidas.
   - **Coluna Direita (Pequenos Blocos de Métricas de Check-in):**
     - **Bloco 1 — Meta Semanal:** Barra de progresso visual (ex: `3 / 4 dias na semana`) com botão rápido para ajustar a meta.
     - **Bloco 2 — Frequência no Mês:** Total de dias treinados no mês atual e percentual de presença.
     - **Bloco 3 — Média Semanal:** Média de dias ativos por semana no período.
     - **Bloco 4 — Ofensiva (Streak):** Sequência atual de semanas batendo a meta ou dias seguidos ativos.
4. **Vitrine de Fichas Prontas (Carrossel / Grid Compacto):**
   - Exibe 3 a 4 sugestões de fichas prontas com nível de dificuldade e tags musculares, além do link **"Ver todas as fichas prontas →"**.

---

### 3.3. Tela de Treino em Andamento (`/treino-ativo`)

- **Navegação entre Listas:** Abas superiores (`Treino A`, `Treino B`, etc.) vindas de `active_workouts`.
- **Persistência Automática (Firestore online-only):**
  - Cada conclusão ou alteração de carga (`weightKg`) / repetições (`reps`) grava em `active_workouts/{userId}` por transação confirmada pelo servidor, sem tocar na ficha original.
  - Em caso de falha de gravação, a alteração não é confirmada na interface e o erro é informado. Nenhuma gravação pendente é mantida localmente.
- **Finalização:**
  - Botão **"Concluir Treino"**:
    1. Grava o registro histórico em `activity_logs` com data e hora atuais.
    2. Cria ou incrementa o documento em `daily_checkins` para o dia de hoje.
    3. Limpa o progresso da lista concluída no documento remoto e avança `currentListIndex` para a próxima lista da ficha (ex: de A para B).

---

### 3.4. Gestão de Fichas Personalizadas (`/fichas`)

- **Limite:** Exibe contador `X / 5 fichas criadas`.
- **CRUD Completo:**
  - Formulário validado com **React Hook Form + Zod**.
  - Permite adicionar até **5 listas** por ficha e até **20 exercícios** por lista.
  - **Seletor Inteligente de Exercícios:** Modal/Drawer com filtro por **Região Muscular** e busca por nome para agilizar o preenchimento.
- **Ação Principal:** Botão **"Usar essa ficha"** clona os dados para `active_workouts/{userId}` e navega para `/treino-ativo`.

---

### 3.5. Catálogo de Fichas Prontas (`/fichas-prontas`)

- **Filtros:** Nível (`Baixo`, `Médio`, `Alto`) e Tags de Região Muscular.
- **Visualização Prévia sem Compromisso:**
  - Ao clicar em qualquer card, abre um `Sheet` (gaveta lateral/inferior) com abas internas para navegar entre todas as listas (A, B, C...) e visualizar todos os exercícios, séries e repetições **antes** de ativar.
  - Botão **"Usar essa ficha"** copia a ficha pronta para `active_workouts/{userId}`.

---

### 3.6. Listas por Região Muscular (`/regioes-musculares`)

- **Agrupamento:** Listas organizadas por grupo muscular com descrição detalhada do objetivo, nível (`Baixo`, `Médio`, `Alto`) e tags.
- **Seleção Múltipla:**
  - O usuário pode marcar 1 ou mais listas (até 5).
  - Barra de ação flutuante oferece duas opções:
    1. **"Usar como Treino em Andamento"**: Envia as listas selecionadas diretamente para `active_workouts/{userId}`.
    2. **"Salvar nas Minhas Fichas"**: Abre um modal simples pedindo o nome da ficha e salva em `workout_sheets` (caso o usuário tenha menos de 5 fichas).

---

### 3.7. Modal de Registro Rápido: Cardio & Atividade Avulsa

- **Campo Seletor de Tipo:** `Corrida` | `Bike` | `Atividade Avulsa`.
- **Comportamento Dinâmico (React Hook Form + Zod):**
  - **Campos Comuns:** Data/Hora (padrão: agora), Duração (min), Calorias (opcional).
  - **Se `Corrida` ou `Bike`:** Exibe `Distância (km)`, `Frequência Cardíaca Média (bpm)` e `Passos`. Calcula automaticamente o _Pace (min/km)_ ou _Velocidade (km/h)_ na tela.
  - **Se `Atividade Avulsa`:** Exibe `Nome da Atividade` (obrigatório, ex: _Futebol_, _Natação_, _Trilha_) e `Observações`.

---

## 4. Arquitetura de Diretórios e Padrões de Código

Estrutura centralizada separando domínios globais (`schemas`, `stores`, `repositories`, `services`) e encapsulando o estado de cada rota via Contexto.

```text
src/
├── config/
│   └── firebase.ts                     # Configuração Firebase App, GoogleAuthProvider e Firestore
├── schemas/                            # Diretório centralizado de contratos Zod e tipos
│   ├── auth.schema.ts
│   ├── workout.schema.ts
│   └── activity.schema.ts
├── stores/                             # Diretório centralizado de estados globais (Zustand)
│   └── useAuthStore.ts                 # Autenticação, dados do usuário e status da sessão
├── repositories/                       # Acesso puro ao Firestore (CRUD e queries)
│   ├── user.repository.ts
│   ├── workoutSheet.repository.ts
│   ├── activeWorkout.repository.ts
│   ├── catalog.repository.ts
│   └── activity.repository.ts
├── services/                           # Orquestração de regras de negócio e transações (Batch)
│   ├── auth.service.ts
│   ├── workout.service.ts              # Lógica de clonagem (Origem -> active_workouts)
│   └── activity.service.ts             # Criação de log + atualização atômica do daily_checkin
├── components/
│   ├── ui/                             # Componentes base shadcn/ui (Button, Dialog, Sheet, Calendar...)
│   └── shared/                         # Componentes reutilizáveis entre páginas
│       ├── AuthProvider.tsx            # Observação da sessão Firebase ao iniciar PWA
│       └── QuickActivityModal.tsx      # Modal unificado de Cardio e Atividade Avulsa
└── pages/                              # Organizado por página: Contexto + JSX + Hook local
    ├── Login/
    │   └── LoginPage.tsx               # JSX + useLoginPage() no mesmo arquivo
    ├── Home/
    │   ├── HomeContext.tsx             # Compartilha apenas variáveis e setters da Home
    │   ├── HomePage.tsx                # JSX + useHomePage() no mesmo arquivo
    │   └── components/
    │       ├── ActiveWorkoutCard.tsx   # JSX + useActiveWorkoutCard() no mesmo arquivo
    │       ├── CheckinCalendar.tsx     # JSX + useCheckinCalendar() no mesmo arquivo
    │       ├── CheckinMetricsGrid.tsx  # Blocos de métricas ao lado do calendário
    │       ├── DayDetailsModal.tsx     # Modal de atividades do dia clicado
    │       └── PresetShowcase.tsx      # Vitrine de fichas prontas
    ├── ActiveWorkout/
    │   ├── ActiveWorkoutContext.tsx
    │   ├── ActiveWorkoutPage.tsx       # JSX + useActiveWorkoutPage() (com persistência Firestore online-only)
    │   └── components/
    │       └── ExerciseExecutionRow.tsx
    ├── WorkoutSheets/
    │   ├── SheetsContext.tsx
    │   ├── SheetsPage.tsx
    │   └── components/
    │       ├── SheetFormDrawer.tsx
    │       └── ExercisePickerModal.tsx
    └── Explore/
        ├── ExploreContext.tsx
        ├── PresetSheetsPage.tsx
        └── MuscleListsPage.tsx
```

---

## 5. Convenções Técnicas Obrigatórias

1. **Separação Lógica vs. Visual no Mesmo Arquivo:**
   - Todo componente principal de página ou subcomponente complexo deve declarar seu _custom hook_ de lógica no mesmo arquivo (ex: `function useHomePage()`) retornando estados e manipuladores para o componente JSX.
2. **Contexto por Página Minimalista:**
   - Cada página possui um `Context` contendo estritamente **variáveis de estado e seus respectivos `setState`**. Métodos de negócio e eventos residem nos hooks dos componentes que os disparam.
3. **Estilização:**
   - Uso exclusivo de classes utilitárias Tailwind CSS combinadas via utilitário `cn()` (`clsx` + `tailwind-merge`) sobre componentes `shadcn/ui`.
4. **Validação:**
   - Todos os formulários (Login, Ficha Personalizada, Edição de Carga, Registro de Cardio/Avulsa) utilizam `react-hook-form` acoplado ao `@hookform/resolvers/zod`.
