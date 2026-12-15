/**
 * Курсорная keyset-пагинация по (createdAt, id) — решение плана §6.
 * Курсор непрозрачен для клиента: base64url от "createdAtMs:id".
 */
export interface Cursor {
  createdAt: Date;
  id: number;
}

export function encodeCursor(c: Cursor): string {
  return Buffer.from(`${c.createdAt.getTime()}:${c.id}`).toString('base64url');
}

export function decodeCursor(raw: string | undefined): Cursor | null {
  if (!raw) return null;
  try {
    const [ms, id] = Buffer.from(raw, 'base64url').toString('utf8').split(':');
    const createdAt = new Date(Number(ms));
    const idNum = Number(id);
    if (Number.isNaN(createdAt.getTime()) || !Number.isInteger(idNum)) return null;
    return { createdAt, id: idNum };
  } catch {
    return null;
  }
}
