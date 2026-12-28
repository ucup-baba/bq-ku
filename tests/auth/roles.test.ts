import { describe, it, expect } from 'vitest';
import { canEditSantri, canDeleteSantri, canManageUsers, canManageDonatur, canManageSitus, getRoleLabel, ALL_ROLES } from '@/lib/auth/roles';

describe('izin berbasis banyak peran', () => {
  it('ADMIN_SANTRI boleh mengubah santri, tidak boleh menghapus', () => {
    expect(canEditSantri(['ADMIN_SANTRI'])).toBe(true);
    expect(canDeleteSantri(['ADMIN_SANTRI'])).toBe(false);
  });
  it('ADMIN_DONATUR tidak menyentuh santri', () => {
    expect(canEditSantri(['ADMIN_DONATUR'])).toBe(false);
    expect(canManageDonatur(['ADMIN_DONATUR'])).toBe(true);
  });
  it('SUPERADMIN boleh semuanya', () => {
    expect(canDeleteSantri(['SUPERADMIN'])).toBe(true);
    expect(canManageUsers(['SUPERADMIN'])).toBe(true);
    expect(canManageDonatur(['SUPERADMIN'])).toBe(true);
  });
  it('peran ganda menggabungkan izin', () => {
    expect(canEditSantri(['ADMIN_SANTRI', 'ADMIN_DONATUR'])).toBe(true);
    expect(canManageDonatur(['ADMIN_SANTRI', 'ADMIN_DONATUR'])).toBe(true);
  });
  it('label peran berbahasa Indonesia', () => {
    expect(getRoleLabel('ADMIN_DONATUR')).toMatch(/Donatur/i);
  });
  it('peran Pengurus Yayasan terdaftar', () => {
    expect(getRoleLabel('PENGURUS')).toBe('Pengurus Yayasan');
    expect(ALL_ROLES).toContain('PENGURUS');
  });
  it('peran Pustakawan terdaftar', () => {
    expect(ALL_ROLES).toContain('PUSTAKAWAN');
    expect(getRoleLabel('PUSTAKAWAN')).toBe('Pustakawan');
  });
  it('peran Humas hanya mengelola website', () => {
    expect(ALL_ROLES).toContain('HUMAS');
    expect(getRoleLabel('HUMAS')).toBe('Humas');
    expect(canManageSitus(['HUMAS'])).toBe(true);
    expect(canManageSitus(['SUPERADMIN'])).toBe(true);
    expect(canManageSitus(['ADMIN_SANTRI', 'ADMIN_DONATUR', 'PENGURUS', 'PUSTAKAWAN', 'VIEWER'])).toBe(false);
    expect(canEditSantri(['HUMAS']) || canManageDonatur(['HUMAS']) || canManageUsers(['HUMAS'])).toBe(false);
  });
});
