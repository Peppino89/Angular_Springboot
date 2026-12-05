import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { BarberServiceApiService } from '../../core/services/barber-service-api.service';
import { BarberServiceResponse } from '../../core/models/barber-service/barber-service-response';
import { AuthService } from '../../core/services/auth-service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent implements OnInit {
  private readonly barberServiceApi = inject(BarberServiceApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isLoggedIn = inject(AuthService).isLoggedIn;
  private readonly services = signal<BarberServiceResponse[]>([]);

  readonly servicesLoading = signal(true);
  readonly servicesErrorMessage = signal<string | null>(null);
  readonly featuredServices = computed(() => this.services().slice(0, 3));
  readonly bookingLink = computed(() => this.isLoggedIn() ? '/bookings/new' : '/auth/register');
  readonly backendUrl = environment.backendUrl;
  readonly priceFormatter = new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
  });

  ngOnInit(): void {
    this.loadFeaturedServices();
  }

  loadFeaturedServices(): void {
    this.servicesLoading.set(true);
    this.servicesErrorMessage.set(null);

    this.barberServiceApi.getActiveServices()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (services) => {
          this.services.set(services);
          this.servicesLoading.set(false);
        },
        error: () => {
          this.servicesErrorMessage.set('Non è stato possibile caricare i servizi in evidenza.');
          this.servicesLoading.set(false);
        },
      });
  }
}
