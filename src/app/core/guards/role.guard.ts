import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Session } from '../services/auth.service';

export function reserverAuRole(role: Session['role']): CanActivateFn {
  return (_route, state) => {
    if (inject(AuthService).session()?.role === role) {
      return true;
    }
    return inject(Router).createUrlTree(['/connexion', role], {
      queryParams: { returnUrl: state.url },
    });
  };
}
