// Стандартный pull-to-refresh: тянешь список вниз от самого верха — появляется спиннер,
// на отпускании за порогом вызывается onRefresh (перезагрузка данных экрана).
// Работает на тач-устройствах; на десктопе просто прозрачная обёртка-скроллер.
import { useRef, useState, type CSSProperties, type ReactNode, type TouchEvent } from 'react';

const THRESHOLD = 68; // px «чистого» вытягивания для срабатывания
const MAX = 96;

export function PullToRefresh({
  onRefresh,
  onScrollNearEnd,
  children,
  style,
  contentStyle,
}: {
  onRefresh: () => void | Promise<void>;
  onScrollNearEnd?: () => void; // вызывается при приближении к концу списка (бесконечная прокрутка)
  children: ReactNode;
  style?: CSSProperties; // на скролл-контейнер (размеры/фон)
  contentStyle?: CSSProperties; // на внутренний контент (паддинги/лейаут)
}) {
  const ref = useRef<HTMLDivElement>(null);
  const startY = useRef(0);
  const active = useRef(false);
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);

  const onStart = (e: TouchEvent) => {
    if (busy) return;
    if ((ref.current?.scrollTop ?? 0) <= 0) {
      active.current = true;
      startY.current = e.touches[0].clientY;
    }
  };
  const onMove = (e: TouchEvent) => {
    if (!active.current) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy <= 0 || (ref.current?.scrollTop ?? 0) > 0) {
      active.current = false;
      setPull(0);
      return;
    }
    setPull(Math.min(dy * 0.5, MAX)); // резинка
  };
  const onEnd = async () => {
    if (!active.current) return;
    active.current = false;
    if (pull >= THRESHOLD && !busy) {
      setBusy(true);
      setPull(42); // держим спиннер на месте, пока грузим
      try {
        await onRefresh();
      } finally {
        setBusy(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
  };

  const spin = pull > 4 || busy;
  const rot = Math.min(pull / THRESHOLD, 1) * 280;

  // Бесконечная прокрутка: когда до низа осталось меньше ~600px — просим следующую страницу.
  const onScroll = () => {
    if (!onScrollNearEnd) return;
    const el = ref.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 600) onScrollNearEnd();
  };

  return (
    <div
      ref={ref}
      onTouchStart={onStart}
      onTouchMove={onMove}
      onTouchEnd={onEnd}
      onTouchCancel={onEnd}
      onScroll={onScroll}
      style={{ position: 'relative', overflowY: 'auto', WebkitOverflowScrolling: 'touch', overscrollBehaviorY: 'contain', ...style }}
    >
      <div
        style={{
          position: 'absolute', top: 0, left: 0, right: 0, display: 'flex', justifyContent: 'center',
          pointerEvents: 'none', zIndex: 2, opacity: spin ? 1 : 0,
          transform: `translateY(${pull - 32}px)`, transition: active.current ? 'none' : 'transform .2s, opacity .2s',
        }}
      >
        <span
          style={{
            width: 26, height: 26, borderRadius: '50%',
            border: '2.5px solid var(--line-16)', borderTopColor: 'var(--ink-60)', display: 'inline-block',
            animation: busy ? 'spin .7s linear infinite' : 'none',
            transform: busy ? undefined : `rotate(${rot}deg)`,
          }}
        />
      </div>
      <div style={{ ...contentStyle, transform: pull ? `translateY(${pull}px)` : undefined, transition: active.current ? 'none' : 'transform .2s' }}>
        {children}
      </div>
    </div>
  );
}
