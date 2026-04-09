// ─── Usuários e Membros ───────────────────────────────────────
export type UserRole = 'admin' | 'child';

export type Member = {
  id: string;
  name: string;
  role: UserRole;
  avatarUrl: string;
  points: number;
  mascotLevel: number;
  mascotName: string;
  monthGoal: number;
};

// ─── Bonificação e Prêmios ────────────────────────────────────
export type BonusModel = 'raffle' | 'clan_goal' | 'allowance';

export type FamilyPrize = {
  id: string;
  label: string;
  emoji: string;
  custom: boolean;
  selected: boolean;
};

// ─── Grupo Familiar ───────────────────────────────────────────
export type FamilyGroup = {
  id: string;
  name: string;
  emoji?: string;
  inviteCode: string;
  bonusModel: BonusModel;
  monthGoal: number;
  pointsToMoney: number;
  // Lista de prêmios/atividades para o sorteio — gerenciada na FamilyScreen
  prizes: FamilyPrize[];
  members: Member[];
};

// ─── Tarefas ──────────────────────────────────────────────────
export type TaskStatus = 'open' | 'review' | 'done';
export type TaskType   = 'individual' | 'collaborative';

export interface Task {
  id: string;
  familyId?: string;
  title: string;
  description?: string;
  points: number;
  deadline?: string;
  status: TaskStatus;
  type?: TaskType;
  assignedTo: string[];
  proofImageUrl?: string;
  feedback?: string;
  createdAt?: string;
}

export type NewTaskInput = Omit<Task, 'id' | 'familyId' | 'status' | 'createdAt'>;

// ─── Labels e descrições dos modelos ─────────────────────────
export const BONUS_LABELS: Record<BonusModel, string> = {
  raffle:    'Rifa de Esforço',
  clan_goal: 'Meta do Clã',
  allowance: 'Mesada por Mérito',
};

export const BONUS_DESCRIPTIONS: Record<BonusModel, string> = {
  raffle:    'Quem faz mais tarefas tem mais chances no sorteio',
  clan_goal: 'Todos juntos para atingir a meta da família',
  allowance: 'Pontos convertidos em dinheiro no fim do mês',
};

// ─── Prêmios padrão ───────────────────────────────────────────
export const DEFAULT_PRIZES: FamilyPrize[] = [
  { id: 'cinema',    label: 'Cinema',         emoji: '🎬', custom: false, selected: true  },
  { id: 'pizza',     label: 'Pizza',           emoji: '🍕', custom: false, selected: true  },
  { id: 'sushi',     label: 'Sushi',           emoji: '🍣', custom: false, selected: false },
  { id: 'jantar',    label: 'Jantar especial', emoji: '🍽️', custom: false, selected: false },
  { id: 'shopping',  label: 'Shopping',        emoji: '🛍️', custom: false, selected: false },
  { id: 'parque',    label: 'Parque',          emoji: '🎡', custom: false, selected: false },
  { id: 'churrasco', label: 'Churrasco',       emoji: '🥩', custom: false, selected: false },
  { id: 'viagem',    label: 'Viagem',          emoji: '✈️', custom: false, selected: false },
  { id: 'praia',     label: 'Praia',           emoji: '🏖️', custom: false, selected: false },
  { id: 'games',     label: 'Dia de games',    emoji: '🎮', custom: false, selected: false },
];