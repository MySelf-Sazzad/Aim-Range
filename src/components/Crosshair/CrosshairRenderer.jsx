import React, { useImperativeHandle, useRef } from 'react';
import { DEFAULT_CROSSHAIR } from '../../game/systems/CrosshairSystem.js';

/**
 * Pixel-accurate Crosshair renderer used identically in Crosshair Studio Preview
 * and the 3D Training Environment HUD.
 * Supports imperative setError(px) for 60-240fps dynamic firing/movement spread
 * without triggering React re-renders.
 */
export const CrosshairRenderer = React.forwardRef(function CrosshairRenderer(
  { config = DEFAULT_CROSSHAIR, errorPx = 0, scale = 1 },
  ref
) {
  const cfg = { ...DEFAULT_CROSSHAIR, ...config };
  const rootRef = useRef(null);
  const innerTopRef = useRef(null);
  const innerBottomRef = useRef(null);
  const innerLeftRef = useRef(null);
  const innerRightRef = useRef(null);
  const outerTopRef = useRef(null);
  const outerBottomRef = useRef(null);
  const outerLeftRef = useRef(null);
  const outerRightRef = useRef(null);

  useImperativeHandle(ref, () => ({
    setError(px) {
      const e = Math.max(0, Number(px) || 0);
      const inOff = (cfg.innerOffset + e) * scale;
      const outOff = (cfg.outerOffset + e * 1.35) * scale;
      if (innerTopRef.current) innerTopRef.current.style.transform = `translate(-50%, ${-inOff}px) translateY(-100%)`;
      if (innerBottomRef.current) innerBottomRef.current.style.transform = `translate(-50%, ${inOff}px)`;
      if (innerLeftRef.current) innerLeftRef.current.style.transform = `translate(${-inOff}px, -50%) translateX(-100%)`;
      if (innerRightRef.current) innerRightRef.current.style.transform = `translate(${inOff}px, -50%)`;

      if (outerTopRef.current) outerTopRef.current.style.transform = `translate(-50%, ${-outOff}px) translateY(-100%)`;
      if (outerBottomRef.current) outerBottomRef.current.style.transform = `translate(-50%, ${outOff}px)`;
      if (outerLeftRef.current) outerLeftRef.current.style.transform = `translate(${-outOff}px, -50%) translateX(-100%)`;
      if (outerRightRef.current) outerRightRef.current.style.transform = `translate(${outOff}px, -50%)`;
    },
    setKickOffset(xPx = 0, yPx = 0) {
      if (rootRef.current) {
        const x = Number(xPx) || 0;
        const y = Number(yPx) || 0;
        rootRef.current.style.transform =
          x === 0 && y === 0 ? '' : `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      }
    },
  }));

  const outlineShadow = cfg.outline
    ? `0 0 0 ${cfg.outlineThickness * scale}px rgba(0, 0, 0, ${cfg.outlineOpacity})`
    : 'none';

  const inLen = cfg.innerLength * scale;
  const inThick = cfg.innerThickness * scale;
  const inOff = (cfg.innerOffset + errorPx) * scale;

  const outLen = cfg.outerLength * scale;
  const outThick = cfg.outerThickness * scale;
  const outOff = (cfg.outerOffset + errorPx * 1.35) * scale;

  const dotSize = cfg.centerDotSize * scale;

  return (
    <div ref={rootRef} className="pointer-events-none relative h-0 w-0 select-none">
      {/* Center Dot */}
      {cfg.centerDot && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: `${dotSize}px`,
            height: `${dotSize}px`,
            transform: 'translate(-50%, -50%)',
            backgroundColor: cfg.color,
            opacity: cfg.centerDotOpacity,
            boxShadow: outlineShadow,
          }}
        />
      )}

      {/* Inner Lines */}
      {inLen > 0 && (
        <>
          <div
            ref={innerTopRef}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: `${inThick}px`,
              height: `${inLen}px`,
              transform: `translate(-50%, ${-inOff}px) translateY(-100%)`,
              backgroundColor: cfg.color,
              opacity: cfg.innerOpacity,
              boxShadow: outlineShadow,
            }}
          />
          <div
            ref={innerBottomRef}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: `${inThick}px`,
              height: `${inLen}px`,
              transform: `translate(-50%, ${inOff}px)`,
              backgroundColor: cfg.color,
              opacity: cfg.innerOpacity,
              boxShadow: outlineShadow,
            }}
          />
          <div
            ref={innerLeftRef}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: `${inLen}px`,
              height: `${inThick}px`,
              transform: `translate(${-inOff}px, -50%) translateX(-100%)`,
              backgroundColor: cfg.color,
              opacity: cfg.innerOpacity,
              boxShadow: outlineShadow,
            }}
          />
          <div
            ref={innerRightRef}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: `${inLen}px`,
              height: `${inThick}px`,
              transform: `translate(${inOff}px, -50%)`,
              backgroundColor: cfg.color,
              opacity: cfg.innerOpacity,
              boxShadow: outlineShadow,
            }}
          />
        </>
      )}

      {/* Outer Lines */}
      {outLen > 0 && (
        <>
          <div
            ref={outerTopRef}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: `${outThick}px`,
              height: `${outLen}px`,
              transform: `translate(-50%, ${-outOff}px) translateY(-100%)`,
              backgroundColor: cfg.color,
              opacity: cfg.outerOpacity,
              boxShadow: outlineShadow,
            }}
          />
          <div
            ref={outerBottomRef}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: `${outThick}px`,
              height: `${outLen}px`,
              transform: `translate(-50%, ${outOff}px)`,
              backgroundColor: cfg.color,
              opacity: cfg.outerOpacity,
              boxShadow: outlineShadow,
            }}
          />
          <div
            ref={outerLeftRef}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: `${outLen}px`,
              height: `${outThick}px`,
              transform: `translate(${-outOff}px, -50%) translateX(-100%)`,
              backgroundColor: cfg.color,
              opacity: cfg.outerOpacity,
              boxShadow: outlineShadow,
            }}
          />
          <div
            ref={outerRightRef}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: `${outLen}px`,
              height: `${outThick}px`,
              transform: `translate(${outOff}px, -50%)`,
              backgroundColor: cfg.color,
              opacity: cfg.outerOpacity,
              boxShadow: outlineShadow,
            }}
          />
        </>
      )}
    </div>
  );
});
