import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth-service';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.css',
})
export class ResetPasswordComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly location = inject(Location);
  private readonly formBuilder = inject(FormBuilder);
  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';

  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly linkState = signal<'checking' | 'valid' | 'invalid' | 'unavailable'>('checking');
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly submitError = signal<string | null>(null);
  readonly showNewPassword = signal(false);
  readonly showConfirmPassword= signal(false);

  readonly form = this.formBuilder.nonNullable.group({
    newPassword: ['', [
      Validators.required,
      Validators.minLength(6),
      Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!]).*$/),
    ]],
    confirmNewPassword: ['', Validators.required],
  });

  ngOnInit(): void {
    this.checkLink();
  }

  checkLink(): void {
    if (!this.token) {
      this.linkState.set('invalid');
      return;
    }

    this.linkState.set('checking');
    this.authService.validatePasswordResetToken(this.token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ valid }) => this.linkState.set(valid ? 'valid' : 'invalid'),
        error: (error: HttpErrorResponse) => {
          this.linkState.set(error.status === 400 ? 'invalid' : 'unavailable');
        },
      });
  }

  toggleNewPassword():void{
    this.showNewPassword.update(visible => !visible);
  }

  toggleConfirmPassword():void{
    this.showConfirmPassword.update(visible=>!visible);
  }

  submit(): void {
    if (this.linkState() !== 'valid' || this.saving() || this.saved()) {
      return;
    }

    this.submitError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const passwords = this.form.getRawValue();
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      this.submitError.set('Le password non coincidono.');
      return;
    }

    this.saving.set(true);
    this.authService.resetPassword({ token: this.token, ...passwords })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.form.reset();
          this.authService.logout();
          this.location.replaceState('/reset-password');
          this.saved.set(true);
        },
        error: (error: HttpErrorResponse) => {
          this.submitError.set(
            error.status === 400
              ? 'Il link potrebbe essere scaduto. Verifica il link prima di riprovare.'
              : 'Non è stato possibile salvare la password. Riprova tra poco.',
          );
          if (error.status === 400) {
            this.checkLink();
          }
        },
      });
  }
}
