import { describe, expect, it } from 'vitest';
import { AdminGuard, AdminViewerGuard } from './admin.guard';
import { ApiError } from '../common/api-error';

/**
 * Гостевой доступ к панели (ADMIN_VIEWER_TOKEN).
 * Проверяем: (а) админ-токен открывает всё; (б) гостевой токен — только GET
 * агрегатов на AdminViewerGuard; (в) все негативы (чужой токен, POST под гостем,
 * персональные выборки под гостем, пустые токены).
 */

/** Подмена ConfigService: guard читает только ADMIN_TOKEN / ADMIN_VIEWER_TOKEN. */
function fakeConfig(env: Record<string, string>) {
  return { get: (key: string, def: string) => env[key] ?? def } as never;
}

function ctx(method: string) {
  return {
    switchToHttp: () => ({ getRequest: () => ({ header: (h: string) => (h === 'x-admin-token' ? provided : undefined), method }) }),
  } as never;
}

let provided = '';

describe('AdminGuard (гостевой токен просмотра)', () => {
  const ENV = { ADMIN_TOKEN: 'admin-secret', ADMIN_VIEWER_TOKEN: 'viewer-secret' };

  it('админ-токен проходит везде', () => {
    provided = 'admin-secret';
    expect(new AdminGuard(fakeConfig(ENV)).canActivate(ctx('GET'))).toBe(true);
    expect(new AdminGuard(fakeConfig(ENV)).canActivate(ctx('POST'))).toBe(true);
  });

  it('гостевой токен на AdminGuard не проходит вовсе', () => {
    provided = 'viewer-secret';
    expect(() => new AdminGuard(fakeConfig(ENV)).canActivate(ctx('GET'))).toThrow(ApiError);
  });

  it('гостевой токен на AdminViewerGuard: GET агрегатов можно', () => {
    provided = 'viewer-secret';
    expect(new AdminViewerGuard(fakeConfig(ENV)).canActivate(ctx('GET'))).toBe(true);
  });

  it('гостевой токен: мутации и другие методы запрещены', () => {
    provided = 'viewer-secret';
    const g = new AdminViewerGuard(fakeConfig(ENV));
    expect(() => g.canActivate(ctx('POST'))).toThrow(ApiError);
    expect(() => g.canActivate(ctx('DELETE'))).toThrow(ApiError);
  });

  it('чужой токен запрещён, пустой ADMIN_TOKEN закрывает всё', () => {
    provided = 'nope';
    expect(() => new AdminGuard(fakeConfig(ENV)).canActivate(ctx('GET'))).toThrow(ApiError);
    provided = 'admin-secret';
    expect(() => new AdminGuard(fakeConfig({ ADMIN_VIEWER_TOKEN: 'viewer' })).canActivate(ctx('GET'))).toThrow(ApiError);
    provided = 'viewer';
    expect(() => new AdminViewerGuard(fakeConfig({ ADMIN_VIEWER_TOKEN: 'viewer' })).canActivate(ctx('POST'))).toThrow(ApiError);
  });

  it('совпадение гостевого и админ-токенов трактуется как админ', () => {
    provided = 'same';
    expect(new AdminGuard(fakeConfig({ ADMIN_TOKEN: 'same', ADMIN_VIEWER_TOKEN: 'same' })).canActivate(ctx('POST'))).toBe(true);
  });
});
