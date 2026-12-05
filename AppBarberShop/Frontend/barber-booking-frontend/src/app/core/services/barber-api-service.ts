import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';
import { AvailabilityResponse } from '../models/barber/availability-response';
import { BarberResponse } from '../models/barber/barber-response';

@Injectable({
  providedIn: 'root',
})
export class BarberApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/barbers`;

  getActiveBarbers(): Observable<BarberResponse[]> {
    return this.http.get<BarberResponse[]>(this.apiUrl);
  }

  getAvailability(barberId: number, date: string): Observable<AvailabilityResponse> {
    return this.http.get<AvailabilityResponse>(`${this.apiUrl}/${barberId}/availability`, {
      params: { date },
    });
  }
}
