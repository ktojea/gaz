import { describe, expect, it } from 'vitest';
import { encodeCursor, decodeCursor } from '../common/cursor';

/**
 * Keyset-курсор каталога (решение плана §6): round-trip и устойчивость к мусору.
 * Курсор кодирует пару (createdAt, id) и должен восстанавливаться без потерь,
 * а битый вход — деградировать в null (трактуется как «с начала выдачи»).
 */
describe('cursor encode/decode (keyset по createdAt,id)', () => {
  it('позитив: round-trip сохраняет createdAt (мс) и id', () => {
    const createdAt = new Date('2026-01-15T10:20:30.000Z');
    const id = 12345;

    const raw = encodeCursor({ createdAt, id });
    const back = decodeCursor(raw);

    expect(back).not.toBeNull();
    expect(back!.id).toBe(id);
    expect(back!.createdAt.getTime()).toBe(createdAt.getTime());
  });

  it('позитив: курсор непрозрачен (base64url, без служебных символов)', () => {
    const raw = encodeCursor({ createdAt: new Date(0), id: 1 });
    // base64url не содержит "+", "/", "="
    expect(raw).not.toMatch(/[+/=]/);
  });

  it('негатив: пустой/undefined курсор → null', () => {
    expect(decodeCursor(undefined)).toBeNull();
    expect(decodeCursor('')).toBeNull();
  });

  it('негатив: битый (не base64/мусор) курсор → null, а не throw', () => {
    expect(decodeCursor('!!!not-a-cursor!!!')).toBeNull();
  });

  it('негатив: некорректная дата в курсоре → null', () => {
    // "abc:5" → Number("abc") = NaN → невалидная дата
    const raw = Buffer.from('abc:5').toString('base64url');
    expect(decodeCursor(raw)).toBeNull();
  });

  it('негатив: нецелочисленный id → null', () => {
    const raw = Buffer.from('1000:notint').toString('base64url');
    expect(decodeCursor(raw)).toBeNull();
  });
});
