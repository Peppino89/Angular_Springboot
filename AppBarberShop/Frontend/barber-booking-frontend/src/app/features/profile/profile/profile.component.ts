import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth-service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly currentUser = this.authService.currentUser;
  readonly sendingResetLink = signal(false);
  readonly resetLinkError = signal<string | null>(null);

  sendResetLink(dialog: HTMLDialogElement): void {
    const email = this.currentUser()?.email;
    if (!email || this.sendingResetLink() || dialog.open) {
      return;
    }

    this.sendingResetLink.set(true);
    this.resetLinkError.set(null);

    this.authService.requestPasswordReset(email)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.sendingResetLink.set(false)),
      )
      .subscribe({
        next: () => dialog.showModal(),
        error: () => {
          this.resetLinkError.set('Non è stato possibile inviare il link. Riprova tra poco.');
        },
      });
  }
}
