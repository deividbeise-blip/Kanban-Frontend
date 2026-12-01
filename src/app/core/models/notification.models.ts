export interface Notification {
  id: number;
  message: string;
  isRead: boolean;
  createdAt: string;
  userId: number;
  taskId: number | null;
}
