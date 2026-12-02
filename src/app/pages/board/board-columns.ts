import { TaskStatus } from '../../core/models/task.models';

export interface BoardColumn {
  status: TaskStatus;
  /** Classe Tailwind com a cor da coluna (tokens --color-col-* em styles.css). */
  colorClass: string;
  /** Usado em data-testid para testes E2E: column-todo, column-doing... */
  slug: string;
}

/** As 4 colunas do board, na ordem do fluxo. */
export const BOARD_COLUMNS: readonly BoardColumn[] = [
  { status: 'To do', colorClass: 'bg-col-todo', slug: 'todo' },
  { status: 'Doing', colorClass: 'bg-col-doing', slug: 'doing' },
  { status: 'Revision', colorClass: 'bg-col-revision', slug: 'revision' },
  { status: 'Done', colorClass: 'bg-col-done', slug: 'done' },
];
