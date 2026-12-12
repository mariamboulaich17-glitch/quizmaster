import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RoleService } from '../services/role.service';

export const professeurGuard: CanActivateFn = () => {
  const role = inject(RoleService);
  if (role.estProfesseur()) {
    return true;
  }
  role.connexionDemandee.set(true);
  return inject(Router).parseUrl('/catalogue');
};
