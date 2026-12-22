import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';

interface FitScreenStageProps {
  /** Lock both width & height tightly inside viewport (fullscreen mode). */
  active: boolean;
  /** Natural desktop width used as reference for crisp scaling in portrait & landscape. */
  preferredWidth?: number;
  children: React.ReactNode;
}

/**
 * Keeps every game fitting cleanly inside the screen with ZERO horizontal overflow
 * in both portrait and landscape orientations (fullscreen or normal view).
 * - Fullscreen (`active=true`): locks & scales both X and Y to fit 100% with no scroll.
 * - Normal portrait: scales X down cleanly when the viewport is narrower than the board
 *   (e.g., 14-column Okey ıstaka on a phone) and reserves exact scaled height.
 * - Short landscape (`height <= 560 && width > height`): fits both X and Y automatically.
 */
export function FitScreenStage({ active, preferredWidth, children }: FitScreenStageProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [metrics, setMetrics] = useState<{ scale: number; boxH: number | null; fitBoth: boolean }>({
    scale: 1,
    boxH: null,
    fitBoth: active,
  });

  const recompute = useCallback(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isShortLandscape = vw > vh && vh <= 560;
    const fitBoth = active || isShortLandscape;

    const availW = Math.max(120, outer.clientWidth - (fitBoth ? 8 : 4));
    const availH = Math.max(120, outer.clientHeight - 8);

    const naturalW = Math.max(
      inner.scrollWidth,
      inner.offsetWidth,
      preferredWidth ?? 0,
      1,
    );
    const naturalH = Math.max(inner.scrollHeight, inner.offsetHeight, 1);

    const scaleX = availW / naturalW;
    const nextScale = fitBoth
      ? Math.min(1, scaleX, availH / naturalH)
      : Math.min(1, scaleX);

    const clamped = Math.max(0.28, Number(nextScale.toFixed(4)));
    const boxH = !fitBoth && clamped < 0.999 ? Math.ceil(naturalH * clamped) : null;

    setMetrics((prev) =>
      Math.abs(prev.scale - clamped) > 0.004 || prev.boxH !== boxH || prev.fitBoth !== fitBoth
        ? { scale: clamped, boxH, fitBoth }
        : prev,
    );
  }, [active, preferredWidth]);

  useLayoutEffect(() => {
    recompute();
    const raf = window.requestAnimationFrame(recompute);
    const t1 = window.setTimeout(recompute, 120);
    const t2 = window.setTimeout(recompute, 320);

    const ro = new ResizeObserver(recompute);
    if (outerRef.current) ro.observe(outerRef.current);
    if (innerRef.current) ro.observe(innerRef.current);
    window.addEventListener('resize', recompute);
    window.addEventListener('orientationchange', recompute);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro.disconnect();
      window.removeEventListener('resize', recompute);
      window.removeEventListener('orientationchange', recompute);
    };
  }, [recompute]);

  const useFixedWidth = Boolean(preferredWidth && (metrics.fitBoth || metrics.scale < 0.999));

  return (
    <div
      ref={outerRef}
      className={`w-full flex justify-center overflow-x-clip ${
        metrics.fitBoth
          ? 'fit-stage-active h-full items-center overflow-hidden overscroll-none'
          : 'fit-stage-inline items-start'
      }`}
      style={{
        height: !metrics.fitBoth && metrics.boxH !== null ? `${metrics.boxH}px` : undefined,
        touchAction: metrics.fitBoth ? 'none' : 'pan-y',
      }}
    >
      <div
        ref={innerRef}
        className={`shrink-0 flex justify-center ${
          metrics.fitBoth ? 'items-center origin-center' : 'items-start origin-top'
        }`}
        style={{
          width: useFixedWidth ? `${preferredWidth}px` : '100%',
          maxWidth: useFixedWidth ? 'none' : preferredWidth ? `${preferredWidth}px` : '100%',
          transform: metrics.scale < 0.999 ? `scale(${metrics.scale})` : undefined,
          willChange: metrics.scale < 0.999 ? 'transform' : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
}
