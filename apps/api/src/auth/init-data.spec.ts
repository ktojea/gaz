import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyInitData } from './init-data';

const BOT_TOKEN = '123456:TEST-TOKEN';

/** Собирает валидный initData с корректной подписью для заданного auth_date. */
function buildInitData(authDate: number, user = { id: 42, username: 'anya', first_name: 'Аня' }): string {
  const params = new URLSearchParams();
  params.set('auth_date', String(authDate));
  params.set('user', JSON.stringify(user));
  params.set('query_id', 'AAETEST');

  const pairs: string[] = [];
  params.forEach((v, k) => pairs.push(`${k}=${v}`));
  pairs.sort();
  const secret = createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const hash = createHmac('sha256', secret).update(pairs.join('\n')).digest('hex');
  params.set('hash', hash);
  return params.toString();
}

describe('verifyInitData (SR-01, ФТ-001)', () => {
  const now = 1_725_000_000_000; // фиксированное «сейчас» (ms)
  const nowSec = Math.floor(now / 1000);

  it('позитив: валидная подпись в пределах TTL → ok + identity', () => {
    const res = verifyInitData(buildInitData(nowSec), BOT_TOKEN, 86_400, now);
    expect(res.ok).toBe(true);
    expect(res.identity?.id).toBe(42);
    expect(res.identity?.username).toBe('anya');
  });

  it('негатив: отсутствует initData → missing', () => {
    expect(verifyInitData(undefined, BOT_TOKEN, 86_400, now)).toMatchObject({ ok: false, reason: 'missing' });
  });

  it('негатив: подделанная подпись → bad_signature', () => {
    const tampered = buildInitData(nowSec).replace(/hash=[0-9a-f]+/, 'hash=deadbeef');
    expect(verifyInitData(tampered, BOT_TOKEN, 86_400, now)).toMatchObject({ ok: false, reason: 'bad_signature' });
  });

  it('негатив: просроченный auth_date → expired', () => {
    const old = nowSec - 100_000; // старше 86400 c
    expect(verifyInitData(buildInitData(old), BOT_TOKEN, 86_400, now)).toMatchObject({ ok: false, reason: 'expired' });
  });

  it('негатив: пустой токен бота → bad_signature (сервер не сконфигурирован)', () => {
    expect(verifyInitData(buildInitData(nowSec), '', 86_400, now)).toMatchObject({ ok: false, reason: 'bad_signature' });
  });
});
