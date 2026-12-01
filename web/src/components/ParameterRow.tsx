import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconInfoCircle, IconRefresh } from '@tabler/icons-react';

export interface ExpandedRow {
  key: string;
  field: string;
  label: string;
  group: string;
  type: 'float' | 'int' | 'vector';
  axis?: 'x' | 'y' | 'z';
  min: number;
  max: number;
  step: number;
  description: string;
}

interface Props {
  row: ExpandedRow;
  value: number;
  originalValue?: number;
  onChange: (value: number) => void;
  onReset?: () => void;
  groupColor: string;
  modified: boolean;
  compareMode?: boolean;
  readOnly?: boolean;
}

const formatValue = (v: number, type: string): string => {
  if (type === 'int') return String(Math.round(v));
  if (Number.isInteger(v)) return String(v);
  return parseFloat(v.toFixed(6)).toString();
};

const ParameterRow: React.FC<Props> = ({
  row,
  value,
  originalValue,
  onChange,
  onReset,
  groupColor,
  modified,
  compareMode,
  readOnly,
}) => {
  const [localValue, setLocalValue] = useState(formatValue(value, row.type));
  const [showTip, setShowTip] = useState(false);
  const [tipPos, setTipPos] = useState<{ left: number; top: number; above: boolean } | null>(null);
  const focusedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const infoRef = useRef<HTMLSpanElement>(null);
  const localValueRef = useRef(localValue);
  const onChangeRef = useRef(onChange);

  const handleInfoEnter = () => {
    if (infoRef.current) {
      const r = infoRef.current.getBoundingClientRect();
      const TW = 214;
      const MARGIN = 8;
      const vw = window.innerWidth;
      const above = r.top > 120;
      const left = Math.max(MARGIN, Math.min(vw - TW - MARGIN, r.left + r.width / 2 - TW / 2));
      const top  = above ? r.top - 6 : r.bottom + 6;
      setTipPos({ left, top, above });
      setShowTip(true);
    }
  };

  useEffect(() => { localValueRef.current = localValue; }, [localValue]);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useEffect(() => {
    if (!focusedRef.current) {
      setLocalValue(formatValue(value, row.type));
    }
  }, [value, row.type]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el || readOnly) return;
    const onWheel = (e: WheelEvent) => {
      if (document.activeElement !== el) return;
      e.preventDefault();
      const n = parseFloat(localValueRef.current);
      if (isNaN(n)) return;
      const delta = e.deltaY < 0 ? 1 : -1;
      const next = row.type === 'int'
        ? Math.round(n) + delta
        : parseFloat((n + delta * row.step).toFixed(8));
      const clamped = Math.min(row.max, Math.max(row.min, next));
      setLocalValue(formatValue(clamped, row.type));
      onChangeRef.current(clamped);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [readOnly, row.type, row.step, row.min, row.max]);

  const apply = () => {
    const n = parseFloat(localValue);
    if (!isNaN(n)) {
      const final = row.type === 'int' ? Math.round(n) : n;
      onChange(final);
      setLocalValue(formatValue(final, row.type));
    } else {
      setLocalValue(formatValue(value, row.type));
    }
  };

  const rangePct = row.min < row.max
    ? Math.max(0, Math.min(100, ((value - row.min) / (row.max - row.min)) * 100))
    : 0;

  const originalText = originalValue === undefined ? null : formatValue(originalValue, row.type);

  return (
    <div className={`param-row${modified ? ' modified' : ''}`}>
      <div className="param-accent" style={{ background: groupColor }} />
      <div className="param-main">
        <div className="param-label-group">
          <span className="param-label">{row.label}</span>
          {row.description && (
            <>
              <span
                ref={infoRef}
                className="param-info-icon"
                onMouseEnter={handleInfoEnter}
                onMouseLeave={() => setShowTip(false)}
              >
                <IconInfoCircle size={10} />
              </span>
              {showTip && tipPos && createPortal(
                <div
                  className="param-tooltip"
                  style={{
                    left: tipPos.left,
                    top: tipPos.top,
                    transform: tipPos.above ? 'translateY(-100%)' : 'none',
                  }}
                >
                  {row.description}
                </div>,
                document.body
              )}
            </>
          )}
        </div>
        <div className="param-meta-row">
          {compareMode && modified && originalText !== null && <span className="param-compare-value">Was {originalText}</span>}
          {modified && <span className="param-modified-dot" />}
          {modified && onReset && (
            <button
              className="param-row-reset"
              onClick={(e) => { e.stopPropagation(); onReset(); }}
              title="Reset to original"
            >
              <IconRefresh size={9} />
            </button>
          )}
        </div>
      </div>
      <input
        className="param-slider"
        type="range"
        min={row.min}
        max={row.max}
        step={row.step}
        value={value}
        disabled={readOnly}
        onChange={(e) => {
          if (readOnly) return;
          const next = parseFloat(e.target.value);
          if (!Number.isNaN(next)) onChange(next);
        }}
        style={{ ['--slider-fill' as string]: `${rangePct}%`, ['--slider-accent' as string]: groupColor }}
        aria-label={row.label}
      />
      <input
        ref={inputRef}
        className="param-input"
        type="text"
        inputMode="decimal"
        value={localValue}
        disabled={readOnly}
        onChange={(e) => setLocalValue(e.target.value)}
        onFocus={() => { focusedRef.current = true; }}
        onBlur={() => {
          focusedRef.current = false;
          apply();
        }}
        onKeyDown={(e) => {
          if (readOnly) return;
          if (e.key === 'Enter') {
            apply();
            (e.target as HTMLInputElement).blur();
          } else if (e.key === 'Escape') {
            focusedRef.current = false;
            setLocalValue(formatValue(value, row.type));
            (e.target as HTMLInputElement).blur();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            const n = parseFloat(localValue);
            if (!isNaN(n)) {
              const next = row.type === 'int'
                ? Math.round(n) + 1
                : parseFloat((n + row.step).toFixed(8));
              setLocalValue(formatValue(next, row.type));
              onChange(next);
            }
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            const n = parseFloat(localValue);
            if (!isNaN(n)) {
              const next = row.type === 'int'
                ? Math.round(n) - 1
                : parseFloat((n - row.step).toFixed(8));
              setLocalValue(formatValue(next, row.type));
              onChange(next);
            }
          }
        }}
      />
    </div>
  );
};

export default ParameterRow;
