import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Restricts a route to users whose `role` field matches one of the given values.
 * Roles are free-form clinical role strings (e.g. "Pulmonologist", "Admin", "Nurse").
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
