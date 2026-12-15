// Бегущая строка: контейнер с overflow-x:auto (ручная прокрутка пальцем/трекпадом) +
// CSS-анимация НЕПРЕРЫВНОГО бесшовного цикла, включающаяся ТОЛЬКО когда контент шире контейнера.
// Реализация: трек дублируется (два одинаковых сегмента), translateX идёт от 0 до -50% линейно
// и зацикливается — второй сегмент бесшовно «догоняет» первый.
// На время взаимодействия пользователя авто-цикл ставится на паузу.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import './Marquee.css';

export function Marquee({
  children,
  style,
  trackStyle,
}: {
  children: ReactNode;
  style?: CSSProperties;
  trackStyle?: CSSProperties;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const segRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [duration, setDuration] = useState(9);
  const [paused, setPaused] = useState(false);

  // Пересчитываем, помещается ли контент, и подбираем длительность по ширине одного сегмента
  // (постоянная скорость движения независимо от длины строки).
  useLayoutEffect(() => {
    const measure = () => {
      const wrap = wrapRef.current;
      const seg = segRef.current;
      const content = contentRef.current;
      if (!wrap || !seg || !content) return;
      // Переполнение считаем по ЧИСТОМУ контенту (без цикл-разрыва), чтобы влезающая
      // строка не дублировалась и не ехала. Замер через getBoundingClientRect — scrollWidth/
      // clientWidth округляются до целых, и переполнение в 1–2px не детектится (строка
      // подрезается, но не крутится).
      const isOver = content.getBoundingClientRect().width - wrap.getBoundingClientRect().width > 0.5;
      setOverflow(isOver);
      // ~40px/сек, ограничим снизу, чтобы короткие строки не мелькали слишком быстро.
      setDuration(Math.max(6, seg.scrollWidth / 40));
    };
    measure();
    // Перезамер после раскладки и загрузки шрифтов — иначе overflow может не определиться.
    const raf = requestAnimationFrame(measure);
    const t = setTimeout(measure, 250);
    const fonts = (document as unknown as { fonts?: { ready?: Promise<unknown> } }).fonts;
    fonts?.ready?.then(measure).catch(() => {});
    const ro = new ResizeObserver(measure);
    if (wrapRef.current) ro.observe(wrapRef.current);
    if (segRef.current) ro.observe(segRef.current);
    if (contentRef.current) ro.observe(contentRef.current);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      ro.disconnect();
    };
  }, [children]);

  // Пауза авто-цикла на время ручного взаимодействия (скролл/тач/наведение), затем возобновление.
  useEffect(() => {
    if (!paused) return;
    const t = setTimeout(() => setPaused(false), 2000);
    return () => clearTimeout(t);
  }, [paused]);

  const onInteract = () => setPaused(true);

  return (
    <div
      ref={wrapRef}
      className={'marquee' + (overflow ? ' is-overflow' : '') + (paused ? ' is-paused' : '')}
      onScroll={onInteract}
      onWheel={onInteract}
      onTouchStart={onInteract}
      onPointerDown={onInteract}
      onMouseEnter={onInteract}
      style={{
        // Жёсткий клип (не auto) — на iOS/Telegram WebView auto иногда не обрезает,
        // и строка вылазит за рамки. Прокрутка — только авто-цикл.
        overflow: 'hidden',
        // iOS WebKit может не клипать composited-слой анимации (will-change: transform)
        // обычным overflow: hidden — clip-path режет гарантированно.
        clipPath: 'inset(0)',
        whiteSpace: 'nowrap',
        maxWidth: '100%',
        ...style,
      }}
    >
      <div
        className="marquee-track"
        style={{ ['--marquee-duration' as string]: duration + 's', ...trackStyle }}
      >
        {/* Влезает → одна статичная копия. Не влезает → второй сегмент включает
            бесшовный цикл при translateX 0…-50% (обе копии идентичны). */}
        <div className="marquee-seg" ref={segRef}>
          <span className="marquee-content" ref={contentRef}>{children}</span>
        </div>
        {overflow && (
          <div className="marquee-seg" aria-hidden="true">
            <span className="marquee-content">{children}</span>
          </div>
        )}
      </div>
    </div>
  );
}
