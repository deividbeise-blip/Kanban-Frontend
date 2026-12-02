import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateTaskRequest, Task, TaskStatus, UpdateTaskRequest } from '../models/task.models';
import { API_BASE_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class TasksApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(API_BASE_URL)}/tasks`;

  byTeam(teamId: number, status?: TaskStatus): Observable<Task[]> {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<Task[]>(`${this.base}/team/${teamId}`, { params });
  }

  /** Qualquer membro da equipe. O responsável precisa ser membro da equipe. */
  create(body: CreateTaskRequest): Observable<Task> {
    return this.http.post<Task>(this.base, body);
  }

  /** Qualquer membro da equipe. */
  update(taskId: number, body: UpdateTaskRequest): Observable<Task> {
    return this.http.put<Task>(`${this.base}/${taskId}`, body);
  }

  /** Qualquer membro; mover para "Done" só o master (RN02), senão 403. */
  updateStatus(taskId: number, status: TaskStatus): Observable<Task> {
    const params = new HttpParams().set('status', status);
    return this.http.patch<Task>(`${this.base}/${taskId}/status`, null, { params });
  }

  /** Qualquer membro da equipe. */
  delete(taskId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${taskId}`);
  }
}
