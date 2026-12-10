import { Component, DestroyRef, inject, signal } from '@angular/core';
import { AuthService } from '../../../core/services/auth-service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { RouterLink } from '@angular/router';


@Component({
  selector: 'app-forgot-password-component',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css',
})
export class ForgotPasswordComponent {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly sending = signal(false);
  readonly errorMessage = signal<string | null>(null);

  submit(dialog: HTMLDialogElement): void {
    if (this.sending()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set(null);
    this.sending.set(true);

    this.authService
      .requestPasswordReset(this.form.getRawValue().email)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.sending.set(false)),
      )
      .subscribe({
        next: () => dialog.showModal(),
        error: () => this.errorMessage.set('Invio non riuscito. Riprova tra poco'),
      });
  }
}
