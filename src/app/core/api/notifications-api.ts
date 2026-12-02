import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Notification } from '../models/notification.models';
import { API_BASE_URL } from './api-config';

/**
 * O contrato diz `isRead`, mas o Jackson costuma serializar um boolean `isRead` como `read`
 * (por causa do getter isRead()). Aceitamos os dois nomes para não depender disso.
 */
type RawNotification = Omit<Notification, 'isRead'> & { isRead?: boolean; read?: boolean };

function normalize(raw: RawNotification): Notification {
  const { read, isRead, ...rest } = raw;
  return { ...rest, isRead: isRead ?? read ?? false };
}

@Injectable({ providedIn: 'root' })
export class NotificationsApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(API_BASE_URL)}/notifications`;

  list(isRead?: boolean): Observable<Notification[]> {
    const params = isRead === undefined ? undefined : new HttpParams().set('isRead', isRead);
    return this.http
      .get<RawNotification[]>(this.base, { params })
      .pipe(map((items) => items.map(normalize)));
  }

  markAsRead(notificationId: number): Observable<void> {
    return this.http.patch<void>(`${this.base}/${notificationId}/read`, null);
  }
}
