import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { RegisterRequest, User } from '../models/user.models';
import { API_BASE_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(API_BASE_URL)}/users`;

  /** Público. E-mail repetido -> 409. */
  register(body: RegisterRequest): Observable<User> {
    return this.http.post<User>(`${this.base}/register`, body);
  }

  me(): Observable<User> {
    return this.http.get<User>(`${this.base}/me`);
  }
}
