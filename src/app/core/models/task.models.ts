/** Status aceitos pelo backend (comparação exata, com maiúsculas e espaço). */
export const TASK_STATUSES = ['To do', 'Doing', 'Revision', 'Done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  /** Responsável pela task. Null quando a task está sem responsável (ex.: ele saiu da equipe). */
  userId: number | null;
  userName: string | null;
  teamId: number;
}

export interface CreateTaskRequest {
  title: string;
  description?: string | null;
  /** Vazio vira 'To do' no backend. */
  status?: TaskStatus;
  userId: number;
  teamId: number;
}

export interface UpdateTaskRequest {
  title: string;
  description?: string | null;
  userId: number;
}
