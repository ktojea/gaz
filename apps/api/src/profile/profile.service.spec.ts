import { describe, expect, it, vi } from 'vitest';
import type { ProfileWriteInput } from '@gaz/shared';
import { ProfileService } from './profile.service';
import { checkReferenceInvariants, type ReferenceSnapshot } from './profile.invariants';
import { ApiError } from '../common/api-error';

/**
 * Ждёт, что промис отклонится с ApiError; проверяет code и (опц.) наличие
 * поля в fields. Возвращает саму ошибку для дополнительных проверок.
 * (Без внешних матчеров вроде jest-extended — только штатный vitest.)
 */
async function expectApiError(promise: Promise<unknown>, code: string, field?: string): Promise<ApiError> {
  try {
    await promise;
  } catch (e) {
    expect(e).toBeInstanceOf(ApiError);
    const err = e as ApiError;
    expect(err.code).toBe(code);
    if (field) expect(err.fields).toHaveProperty(field);
    return err;
  }
  throw new Error('Ожидалась ошибка ApiError, но промис успешно разрешился');
}

// ─── Чистая логика инвариантов (без БД) ─────────────────────────────────

/** Базовый корректный снимок ссылок для одного вуза. */
function okSnapshot(overrides: Partial<ReferenceSnapshot> = {}): ReferenceSnapshot {
  return {
    universityId: 1,
    directionId: 10,
    campusId: 20,
    interestIds: [100],
    skillIds: [],
    lookingForIds: [200],
    canHelpIds: [],
    university: { id: 1, isActive: true },
    direction: { id: 10, isActive: true, universityId: 1 },
    campus: { id: 20, isActive: true, universityId: 1 },
    interests: [{ id: 100, isActive: true }],
    skills: [],
    lookingFor: [{ id: 200, isActive: true }],
    canHelp: [],
    ...overrides,
  };
}

describe('checkReferenceInvariants (SPEC-DATA-01 §Инварианты, ФТ-007..ФТ-010)', () => {
  it('позитив: все ссылки активны и принадлежат вузу → null', () => {
    expect(checkReferenceInvariants(okSnapshot())).toBeNull();
  });

  it('негатив: направление принадлежит другому вузу → поле directionId', () => {
    const fields = checkReferenceInvariants(
      okSnapshot({ direction: { id: 10, isActive: true, universityId: 999 } }),
    );
    expect(fields).not.toBeNull();
    expect(fields).toHaveProperty('directionId');
  });

  it('негатив: кампус принадлежит другому вузу → поле campusId', () => {
    const fields = checkReferenceInvariants(okSnapshot({ campus: { id: 20, isActive: true, universityId: 999 } }));
    expect(fields).toHaveProperty('campusId');
  });

  it('негатив: скрытый интерес (isActive=false) → поле interestIds', () => {
    const fields = checkReferenceInvariants(okSnapshot({ interests: [{ id: 100, isActive: false }] }));
    expect(fields).toHaveProperty('interestIds');
  });

  it('негатив: несуществующий id «что ищу» (нет строки) → поле lookingForIds', () => {
    const fields = checkReferenceInvariants(okSnapshot({ lookingFor: [] }));
    expect(fields).toHaveProperty('lookingForIds');
  });
});

// ─── Сервис с мок-Prisma ────────────────────────────────────────────────

const VALID_INPUT: ProfileWriteInput = {
  name: 'Аня',
  universityId: 1,
  directionId: 10,
  campusId: 20,
  educationLevel: 'бакалавриат',
  interestIds: [100],
  skillIds: [],
  lookingForIds: [200],
  canHelpIds: [],
  about: 'Привет',
  links: [],
};

/**
 * Собирает мок-Prisma, где справочники «активны и принадлежат вузу 1».
 * Отдельные поля можно переопределить через overrides.
 */
function buildPrismaMock(overrides: Record<string, any> = {}) {
  const cardRow = {
    id: 7,
    name: 'Аня',
    username: null,
    photoUrl: null,
    university: { id: 1, name: 'МГУ', abbreviation: null },
    direction: { id: 10, name: 'ПМИ' },
    campus: { id: 20, name: 'ГЗ' },
    course: null,
    educationLevel: 'бакалавриат',
    jobStatus: null,
    company: null,
    about: 'Привет',
    workingOn: null,
    links: [],
    interests: [{ interest: { id: 100, name: 'AI' } }],
    skills: [],
    lookingFor: [{ lookingFor: { id: 200, name: 'Команда' } }],
    canHelp: [],
  };

  return {
    profile: {
      findUnique: vi.fn().mockResolvedValue(cardRow),
      create: vi.fn().mockResolvedValue({ id: 7 }),
      ...overrides.profile,
    },
    university: { findUnique: vi.fn().mockResolvedValue({ id: 1, isActive: true }) },
    direction: { findUnique: vi.fn().mockResolvedValue({ id: 10, isActive: true, universityId: 1 }) },
    campus: { findUnique: vi.fn().mockResolvedValue({ id: 20, isActive: true, universityId: 1 }) },
    interest: { findMany: vi.fn().mockResolvedValue([{ id: 100, isActive: true }]) },
    skill: { findMany: vi.fn().mockResolvedValue([]) },
    lookingFor: { findMany: vi.fn().mockResolvedValue([{ id: 200, isActive: true }]) },
    canHelp: { findMany: vi.fn().mockResolvedValue([]) },
    $transaction: vi.fn(async (cb: any) => cb(buildTxMock())),
    ...overrides,
  };
}

/** Мок tx-клиента внутри $transaction (для create/patch). */
function buildTxMock() {
  return {
    profile: { create: vi.fn().mockResolvedValue({ id: 7 }), update: vi.fn().mockResolvedValue({ id: 7 }) },
    profileInterest: { deleteMany: vi.fn(), createMany: vi.fn() },
    profileSkill: { deleteMany: vi.fn(), createMany: vi.fn() },
    profileLookingFor: { deleteMany: vi.fn(), createMany: vi.fn() },
    profileCanHelp: { deleteMany: vi.fn(), createMany: vi.fn() },
  };
}

describe('ProfileService.create (Фаза 4)', () => {
  it('позитив: нет профиля по telegramId → создаёт и возвращает карточку', async () => {
    const prisma = buildPrismaMock({
      // findUnique(profile): 1-й вызов — проверка дубля по telegramId (null),
      // 2-й — чтение карточки для ответа.
      profile: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValue({
            id: 7,
            name: 'Аня',
            username: null,
            photoUrl: null,
            university: { id: 1, name: 'МГУ', abbreviation: null },
            direction: { id: 10, name: 'ПМИ' },
            campus: { id: 20, name: 'ГЗ' },
            course: null,
            educationLevel: 'бакалавриат',
            jobStatus: null,
            company: null,
            about: 'Привет',
            workingOn: null,
            links: [],
            interests: [{ interest: { id: 100, name: 'AI' } }],
            skills: [],
            lookingFor: [{ lookingFor: { id: 200, name: 'Команда' } }],
            canHelp: [],
          }),
        create: vi.fn().mockResolvedValue({ id: 7 }),
      },
    });
    const svc = new ProfileService(prisma as any);

    const card = await svc.create(42, { username: undefined, photoUrl: undefined }, VALID_INPUT);
    expect(card.id).toBe(7);
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('негатив: профиль по telegramId уже есть → 409 conflict', async () => {
    const prisma = buildPrismaMock({
      profile: { findUnique: vi.fn().mockResolvedValue({ id: 7 }), create: vi.fn() },
    });
    const svc = new ProfileService(prisma as any);

    await expectApiError(svc.create(42, {}, VALID_INPUT), 'conflict');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('негатив: направление не принадлежит вузу → 422 с полем directionId', async () => {
    const prisma = buildPrismaMock({
      profile: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn() },
      direction: { findUnique: vi.fn().mockResolvedValue({ id: 10, isActive: true, universityId: 999 }) },
    });
    const svc = new ProfileService(prisma as any);

    await expectApiError(svc.create(42, {}, VALID_INPUT), 'validation_failed', 'directionId');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('негатив: скрытый интерес (isActive=false) → 422 с полем interestIds', async () => {
    const prisma = buildPrismaMock({
      profile: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn() },
      interest: { findMany: vi.fn().mockResolvedValue([{ id: 100, isActive: false }]) },
    });
    const svc = new ProfileService(prisma as any);

    await expectApiError(svc.create(42, {}, VALID_INPUT), 'validation_failed', 'interestIds');
  });

  it('негатив: несуществующий id интереса (нет строки) → 422 с полем interestIds', async () => {
    const prisma = buildPrismaMock({
      profile: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn() },
      interest: { findMany: vi.fn().mockResolvedValue([]) }, // id 100 не найден
    });
    const svc = new ProfileService(prisma as any);

    await expectApiError(svc.create(42, {}, VALID_INPUT), 'validation_failed', 'interestIds');
  });
});

describe('ProfileService.patch (Фаза 4)', () => {
  it('позитив: замена набора интересов → обновляет и возвращает карточку', async () => {
    const tx = buildTxMock();
    const prisma = buildPrismaMock({
      profile: {
        // 1-й findUnique — текущие university/direction/campus; далее — карточка.
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({ universityId: 1, directionId: 10, campusId: 20 })
          .mockResolvedValue({
            id: 7,
            name: 'Аня',
            username: null,
            photoUrl: null,
            university: { id: 1, name: 'МГУ', abbreviation: null },
            direction: { id: 10, name: 'ПМИ' },
            campus: { id: 20, name: 'ГЗ' },
            course: null,
            educationLevel: 'бакалавриат',
            jobStatus: null,
            company: null,
            about: 'Привет',
            workingOn: null,
            links: [],
            interests: [{ interest: { id: 101, name: 'ML' } }],
            skills: [],
            lookingFor: [{ lookingFor: { id: 200, name: 'Команда' } }],
            canHelp: [],
          }),
      },
      interest: { findMany: vi.fn().mockResolvedValue([{ id: 101, isActive: true }]) },
      $transaction: vi.fn(async (cb: any) => cb(tx)),
    });
    const svc = new ProfileService(prisma as any);

    const card = await svc.patch(7, { interestIds: [101] });
    expect(card.id).toBe(7);
    expect(tx.profileInterest.deleteMany).toHaveBeenCalledWith({ where: { profileId: 7 } });
    expect(tx.profileInterest.createMany).toHaveBeenCalledWith({ data: [{ profileId: 7, interestId: 101 }] });
  });

  it('негатив: пустой lookingForIds при PATCH → 422 с полем lookingForIds', async () => {
    const prisma = buildPrismaMock({
      profile: {
        findUnique: vi.fn().mockResolvedValue({ universityId: 1, directionId: 10, campusId: 20 }),
      },
      lookingFor: { findMany: vi.fn().mockResolvedValue([]) },
    });
    const svc = new ProfileService(prisma as any);

    await expectApiError(svc.patch(7, { lookingForIds: [] }), 'validation_failed', 'lookingForIds');
  });
});
