import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin, Subscription } from 'rxjs';
import { BarberServiceResponse } from '../../../core/models/barber-service/barber-service-response';
import { BarberResponse } from '../../../core/models/barber/barber-response';
import { BarberApiService } from '../../../core/services/barber-api-service';
import { BarberServiceApiService } from '../../../core/services/barber-service-api.service';
import { AvailabilityResponse } from '../../../core/models/barber/availability-response';
import { BookingRequest } from '../../../core/models/booking/booking-request';
import { BookingApiService } from '../../../core/services/booking-api-service';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-new-booking',
  imports: [],
  templateUrl: './new-booking.component.html',
  styleUrl: './new-booking.component.css',
})
export class NewBookingComponent implements OnInit {
  private readonly barberServiceApi = inject(BarberServiceApiService);
  private readonly barberApi = inject(BarberApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly bookingApi = inject(BookingApiService);
  private readonly router = inject(Router);

  readonly services = signal<BarberServiceResponse[]>([]);
  readonly barbers = signal<BarberResponse[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly selectedServiceId = signal<number | null>(null);
  readonly selectedBarberId = signal<number | null>(null);
  readonly selectedDate = signal<string>('');
  readonly availability = signal<AvailabilityResponse | null>(null);
  readonly availabilityError = signal<string | null>(null);
  readonly selectedSlot = signal<string | null>(null);
  readonly submitting = signal<boolean>(false);
  readonly submitError= signal<string|null>(null);

  readonly bookingRequest = computed<BookingRequest | null>(() => {
    const barberServiceId = this.selectedServiceId();
    const barberId = this.selectedBarberId();
    const date = this.selectedDate();
    const slot = this.selectedSlot();

    if (barberServiceId === null || barberId === null || !date || !slot) {
      return null;
    }

    return {
      barberServiceId,
      barberId,
      appointmentDateTime: `${date}T${slot}`,
    };
  });

  readonly priceFormatter = new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
  });
  private availabilityRequest?: Subscription;
  readonly backendUrl=environment.backendUrl;

  ngOnInit(): void {
    forkJoin({
      services: this.barberServiceApi.getActiveServices(),
      barbers: this.barberApi.getActiveBarbers(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ services, barbers }) => {
          this.services.set(services);
          this.barbers.set(barbers);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set('Non è stato possibile caricare i servizi e i barbieri.');
          this.loading.set(false);
        },
      });
  }

  selectService(servicId: number): void {
    this.selectedServiceId.set(servicId);
  }

  selectBarber(barberId: number): void {
    this.selectedBarberId.set(barberId);
    this.loadAvailability();
  }

  selectDate(date: string): void {
    this.selectedDate.set(date);
    this.loadAvailability();
  }

  selectSlot(slot: string): void {
    this.selectedSlot.set(slot);
  }

  confirmBooking():void{
    const request = this.bookingRequest();

    if(!request || this.submitting()){
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);

    this.bookingApi.createBooking(request)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(()=>this.submitting.set(false)),
      ).subscribe({

      next:()=>{this.router.navigate(['/bookings'])},
      error:(error)=>{
        if(error.status === 409){
          this.submitError.set("Questo orario è stato appena occupato. Scegline un'altro.");
          this.loadAvailability();
        }else{
          this.submitError.set("Non è stato possibile inviare la prenotazione.");
        }
      }
    });

  }

  private loadAvailability(): void {
    this.selectedSlot.set(null);
    this.availabilityRequest?.unsubscribe();
    this.availability.set(null);
    this.availabilityError.set(null);

    const barberId = this.selectedBarberId();
    const date = this.selectedDate();

    if (barberId == null || !date) return;

    this.availabilityRequest = this.barberApi
      .getAvailability(barberId, date)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.availability.set(response),
        error: () => this.availabilityError.set('Impossibile caricare gli orari'),
      });
  }
}
