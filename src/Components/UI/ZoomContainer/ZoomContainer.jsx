import React, { useCallback, useMemo, useRef, useState } from "react";

export default function ZoomContainer({
  children,
  padding = 256,
  transitionMs = 400,
  easing = "ease-in-out",
  className = "",
  style = {},
  onZoomStart,
  onZoomEnd,
  // Optional: enable global repaint hack for stubborn Chromium builds
  enableGlobalRepaintHack = false,
}) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);

  const [transform, setTransform] = useState({ scale: 1, dx: 0, dy: 0 });
  const [isZoomed, setIsZoomed] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [activeTarget, setActiveTarget] = useState(null);

  // Compute styles; only apply will-change while animating to avoid lingering unstable GPU layers
  const contentStyle = useMemo(() => {
    const { scale, dx, dy } = transform;
    return {
      width: "100%", height: "100%",
      transformOrigin: "top left",
      // Order: translate then scale (translation is pre-scale)
      transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
      transition: `transform ${transitionMs}ms ${easing}`,
      // Stability hints
      willChange: isAnimating ? "transform" : undefined,
      transformStyle: "flat",
      backfaceVisibility: "hidden",
      contain: "layout paint size",
    };
  }, [transform, transitionMs, easing, isAnimating]);

  // Calculate transform for translate(...) scale(...)
  const computeTransformForTarget = useCallback((targetEl) => {
    const container = containerRef.current;
    if (!container || !targetEl) return null;

    const cRect = container.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();

    const Wc = cRect.width;
    const Hc = cRect.height;

    if (Wc <= 2 * padding || Hc <= 2 * padding) {
      return { scale: 1, dx: 0, dy: 0, reason: "Container too small for padding" };
    }

    const Wt = tRect.width;
    const Ht = tRect.height;

    const xt = tRect.left - cRect.left;
    const yt = tRect.top - cRect.top;

    const sx = (Wc - 2 * padding) / Wt;
    const sy = (Hc - 2 * padding) / Ht;
    let s = Math.min(sx, sy);
    s = Math.max(0.0001, Number(s.toFixed(4))); // clamp precision

    // Centers
    const Cx = Wc / 2, Cy = Hc / 2;
    const Tcx = xt + Wt / 2, Tcy = yt + Ht / 2;

    // translate then scale mapping: final = s * (Tcx + dx, Tcy + dy) = (Cx, Cy)
    let dx = Cx - s * Tcx;
    let dy = Cy - s * Tcy;

    // Snap translations to integers to reduce subpixel/clip culling on Chromium
    dx = Math.round(dx);
    dy = Math.round(dy);

    return { scale: s, dx, dy };
  }, [padding]);

  // Internal: attach transitionend and execute post-animation tasks
  const attachTransitionEnd = useCallback((payload, { isReset = false } = {}) => {
    const content = contentRef.current;
    if (!content) return;

    const handler = (evt) => {
      if (evt.propertyName === "transform") {
        content.removeEventListener("transitionend", handler);
        setIsAnimating(false);
        onZoomEnd?.(payload);

        // IMPORTANT: Only force repaint AFTER zoom-out animation completes
        // to avoid breaking the animation mid-flight.
        if (isReset) {
          // Local repaint: brief visibility toggle and forced reflow
          // const el = contentRef.current;
          // if (el) {
          //   // Force reflow
          //   void el.offsetHeight;
          //   // Toggle visibility for one frame to discard stale compositor tiles
          //   const prevVisibility = el.style.visibility;
          //   el.style.visibility = "hidden";
          //   requestAnimationFrame(() => {
          //     el.style.visibility = prevVisibility || "visible";
          //   });
          // }

          // Optional global repaint hack (Chromium-only behavior similar to browser zoom)
          // if (enableGlobalRepaintHack) {
          //   const html = document.documentElement;
          //   const prev = html.style.zoom || "";
          //   html.style.zoom = "1.0001";
          //   requestAnimationFrame(() => {
          //     html.style.zoom = prev || "1";
          //   });
          // }
        }
      }
    };
    content.addEventListener("transitionend", handler);
  }, [onZoomEnd, enableGlobalRepaintHack]);

  // Apply transform with animation lock
  const applyTransform = useCallback((targetEl) => {
    if (isAnimating) return; // lock during animation

    const result = computeTransformForTarget(targetEl);
    if (!result) return;
    const { scale, dx, dy, reason } = result;
    if (reason) return;

    const payload = { target: targetEl, scale, dx, dy };
    setActiveTarget(targetEl);
    setIsZoomed(true);
    setIsAnimating(true);
    onZoomStart?.(payload);
    setTransform({ scale, dx, dy });

    attachTransitionEnd(payload, { isReset: false });
  }, [computeTransformForTarget, onZoomStart, attachTransitionEnd, isAnimating]);

  // Reset zoom; repaint happens strictly after transitionend
  const resetZoom = useCallback(() => {
    if (isAnimating) return; // prevent mid-animation reset (configurable if needed)

    const prevPayload = { target: activeTarget, ...transform };
    setActiveTarget(null);
    setIsZoomed(false);
    setIsAnimating(true);
    setTransform({ scale: 1, dx: 0, dy: 0 });

    // Attach transitionend with isReset=true to run repaint routine after animation finishes
    attachTransitionEnd(prevPayload, { isReset: true });
  }, [activeTarget, transform, attachTransitionEnd, isAnimating]);

  // Right-click behavior: zoom when idle, reset when already zoomed/animating
  const onContextMenu = useCallback((e) => {
    const containerEl = containerRef.current;
    if (!containerEl) return;
    const targetEl = e.target.closest(".zoomTarget");
    if (targetEl && containerEl.contains(targetEl)) {
      e.preventDefault();
      if (isZoomed || isAnimating) {
        resetZoom();
      } else {
        applyTransform(targetEl);
      }
    }
  }, [applyTransform, resetZoom, isZoomed, isAnimating]);

  const onKeyDown = useCallback((e) => {
    if (e.key === "Escape") {
      resetZoom();
    }
  }, [resetZoom]);

  const onBackgroundClick = useCallback((e) => {
    if (!isZoomed && !isAnimating) return;
    if (e.target === containerRef.current) {
      resetZoom();
    }
  }, [isZoomed, isAnimating, resetZoom]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: "relative",
        width: "100%", height: "100%",
        overflow: "hidden",   // clip only at the container level
        isolation: "isolate", // isolate stacking/pain
        ...style,
      }}
      onContextMenu={onContextMenu}
      onKeyDown={onKeyDown}
      onClick={onBackgroundClick}
      tabIndex={0}
    >
      <div
        ref={contentRef}
        style={contentStyle}
      >
        {children}
      </div>
    </div>
  );
}
