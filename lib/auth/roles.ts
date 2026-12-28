export type UserRole = 'SUPERADMIN' | 'PENGURUS' | 'ADMIN_SANTRI' | 'ADMIN_DONATUR' | 'PUSTAKAWAN' | 'HUMAS' | 'VIEWER';

export interface UserSession {
  id: string;
  username: string;
  nama: string;
  roles: UserRole[];
}

const has = (roles: UserRole[], ...wanted: UserRole[]) => roles.some(r => wanted.includes(r));

export function canEditSantri(roles: UserRole[]): boolean { return has(roles, 'SUPERADMIN', 'ADMIN_SANTRI'); }
export function canDeleteSantri(roles: UserRole[]): boolean { return has(roles, 'SUPERADMIN'); }
export function canVerifyDocuments(roles: UserRole[]): boolean { return has(roles, 'SUPERADMIN', 'ADMIN_SANTRI'); }
export function canManageUsers(roles: UserRole[]): boolean { return has(roles, 'SUPERADMIN'); }
export function canManageDonatur(roles: UserRole[]): boolean { return has(roles, 'SUPERADMIN', 'ADMIN_DONATUR'); }
export function canManageSitus(roles: UserRole[]): boolean { return has(roles, 'SUPERADMIN', 'HUMAS'); }

export const ALL_ROLES: UserRole[] = ['SUPERADMIN', 'PENGURUS', 'ADMIN_SANTRI', 'ADMIN_DONATUR', 'PUSTAKAWAN', 'HUMAS', 'VIEWER'];

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'SUPERADMIN': return 'Superadmin (Penuh)';
    case 'PENGURUS': return 'Pengurus Yayasan';
    case 'ADMIN_SANTRI': return 'Admin Santri';
    case 'ADMIN_DONATUR': return 'Admin Donatur';
    case 'PUSTAKAWAN': return 'Pustakawan';
    case 'HUMAS': return 'Humas';
    case 'VIEWER': return 'Viewer / Wali Santri';
    default: return role;
  }
}
