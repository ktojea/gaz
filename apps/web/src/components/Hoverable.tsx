// Обёртка для эффектов style-hover / style-focus из эталона:
// объединяет базовый стиль с hover/focus-патчем на настоящих событиях мыши/фокуса.
import { useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';

// Ховер применяем ТОЛЬКО на устройствах с настоящим ховером (мышь/трекпад). На тач-webview
// (в т.ч. те, что репортят тач как pointerType:'mouse') ховер «залипал» — рамки не пропадали.
const CAN_HOVER = typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover)').matches;

type ButtonProps = {
  as?: 'button';
  onClick?: (e: MouseEvent) => void;
  disabled?: boolean;
  style: CSSProperties;
  hover?: CSSProperties;
  children?: ReactNode;
  type?: 'button';
};

export function HoverButton({ onClick, disabled, style, hover, children, type = 'button' }: ButtonProps) {
  const [h, setH] = useState(false);
  return (
    <button
      type={type}
      onClick={(e) => { setH(false); onClick?.(e); }}
      disabled={disabled}
      style={h && hover ? { ...style, ...hover } : style}
      // hover только на устройствах с настоящим ховером — иначе «залипает» после тапа (жирные рамки)
      onPointerEnter={(e) => { if (CAN_HOVER && e.pointerType === 'mouse') setH(true); }}
      onPointerLeave={() => setH(false)}
      onPointerCancel={() => setH(false)}
    >
      {children}
    </button>
  );
}

type DivProps = {
  onClick?: (e: MouseEvent) => void;
  style: CSSProperties;
  hover?: CSSProperties;
  children?: ReactNode;
};

export function HoverDiv({ onClick, style, hover, children }: DivProps) {
  const [h, setH] = useState(false);
  return (
    <div
      onClick={(e) => { setH(false); onClick?.(e); }}
      style={h && hover ? { ...style, ...hover } : style}
      onPointerEnter={(e) => { if (CAN_HOVER && e.pointerType === 'mouse') setH(true); }}
      onPointerLeave={() => setH(false)}
      onPointerCancel={() => setH(false)}
    >
      {children}
    </div>
  );
}

type FieldProps = {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  style: CSSProperties;
  focusStyle?: CSSProperties;
  multiline?: boolean;
  onKeyDown?: (e: { key: string }) => void;
};

// Инпут/текстареа с эффектом style-focus.
export function FocusInput({ value, onChange, placeholder, style, focusStyle, multiline, onKeyDown }: FieldProps) {
  const [f, setF] = useState(false);
  const merged = f && focusStyle ? { ...style, ...focusStyle } : style;
  const common = {
    value,
    placeholder,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    onFocus: () => setF(true),
    onBlur: () => setF(false),
    ...(onKeyDown ? { onKeyDown } : {}),
    style: merged,
  };
  return multiline ? <textarea {...common} /> : <input {...common} />;
}
