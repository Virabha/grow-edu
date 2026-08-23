import { Injectable } from '@nestjs/common';

export interface PermissionGroup {
  group: string;
  items: string[];
}

const PERMISSION_CATALOGUE: PermissionGroup[] = [
  {
    group: 'Users',
    items: ['users:read', 'users:write', 'users:delete', 'users:suspend'],
  },
  {
    group: 'Courses & Content',
    items: ['courses:read', 'courses:write', 'courses:delete', 'courses:publish'],
  },
  {
    group: 'Batches',
    items: ['batches:read', 'batches:write', 'batches:delete'],
  },
  {
    group: 'Orders & Payments',
    items: ['orders:read', 'orders:write', 'invoices:read'],
  },
  {
    group: 'Settings',
    items: ['settings:read', 'settings:write'],
  },
  {
    group: 'Reporting',
    items: ['reporting:read'],
  },
  {
    group: 'Community',
    items: ['community:read', 'community:write', 'community:delete'],
  },
  {
    group: 'Media',
    items: ['media:read', 'media:write', 'media:delete'],
  },
  {
    group: 'Notifications',
    items: ['notifications:read', 'notifications:write'],
  },
  {
    group: 'Roles & Admins',
    items: ['roles:read', 'roles:write', 'roles:delete', 'admins:read', 'admins:write'],
  },
];

@Injectable()
export class PermissionsService {
  list(): PermissionGroup[] {
    return PERMISSION_CATALOGUE;
  }
}
