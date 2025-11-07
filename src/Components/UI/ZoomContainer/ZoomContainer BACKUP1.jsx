import React, { useCallback, useMemo, useRef, useState } from "react";

export default function ZoomContainer({
  children,
  padding = 128,
  transitionMs = 280,
  easing = "ease-in-out",
  className = "",
  style = {},
  onZoomStart,
  onZoomEnd,
}) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);

  // Transform state (translate first, then scale)
  const [transform, setTransform] = useState({ scale: 1, dx: 0, dy: 0 });
  const [isZoomed, setIsZoomed] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [activeTarget, setActiveTarget] = useState(null);

  // Compose styles to reduce flicker and improve compositing stability
  const contentStyle = useMemo(() => {
    const { scale, dx, dy } = transform;
    return {
      transformOrigin: "top left",
      width: "100%", height: "100%",
      // Order: translate(...) scale(...). Translation is in pre-scale coords.
      transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
      transition: `transform ${transitionMs}ms ${easing}`,
      willChange: "transform",
      // Compositing and containment hints to avoid paint-invalidation flicker
      transformStyle: "flat",
      backfaceVisibility: "hidden",
      contain: "layout paint size", // confine layout/paint to this subtree
    };
  }, [transform, transitionMs, easing]);

  // Compute transform for translate(...) scale(...)
  const computeTransformForTarget = useCallback(
    (targetEl) => {
      if (!containerRef.current || !targetEl) return null;

      const containerRect = containerRef.current.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();

      const Wc = containerRect.width;
      const Hc = containerRect.height;

      if (Wc <= 2 * padding || Hc <= 2 * padding) {
        return { scale: 1, dx: 0, dy: 0, reason: "Container too small for requested padding" };
      }

      const Wt = targetRect.width;
      const Ht = targetRect.height;

      const xt = targetRect.left - containerRect.left;
      const yt = targetRect.top - containerRect.top;

      // Candidate scales for padding
      const sx = (Wc - 2 * padding) / Wt;
      const sy = (Hc - 2 * padding) / Ht;
      const s = Math.min(sx, sy);

      // Centers (in container coords, pre-transform)
      const Cx = Wc / 2;
      const Cy = Hc / 2;
      const Tcx = xt + Wt / 2;
      const Tcy = yt + Ht / 2;

      // With translate then scale:
      // final center = s * (Tcx + dx, Tcy + dy) must equal (Cx, Cy).
      // => dx = Cx/s - Tcx ; dy = Cy/s - Tcy
      const dx = Cx - s * Tcx;
      const dy = Cy - s * Tcy;

      return { scale: s, dx, dy };
    },
    [padding]
  );

  // Internal: attach a single transitionend listener safely
  const attachTransitionEnd = useCallback((payload) => {
    const content = contentRef.current;
    if (!content) return;

    const handler = (evt) => {
      if (evt.propertyName === "transform") {
        setIsAnimating(false);
        onZoomEnd?.(payload);
        content.removeEventListener("transitionend", handler);
      }
    };
    content.addEventListener("transitionend", handler);
  }, [onZoomEnd]);

  // Apply transform, with lock to avoid race conditions
  const applyTransform = useCallback(
    (targetEl) => {
      if (isAnimating) return; // hard lock: ignore while animating
      const result = computeTransformForTarget(targetEl);
      if (!result) return;

      const { scale, dx, dy, reason } = result;
      if (reason) return; // cannot satisfy padding; skip

      setActiveTarget(targetEl);
      setIsZoomed(true);
      setIsAnimating(true);
      const payload = { target: targetEl, scale, dx, dy };
      onZoomStart?.(payload);
      setTransform({ scale, dx, dy });
      attachTransitionEnd(payload);
    },
    [computeTransformForTarget, onZoomStart, attachTransitionEnd, isAnimating]
  );

  // Reset always works: cancels locks, clears target, transitions back
  const resetZoom = useCallback(() => {
    if (isAnimating) return; // optional: allow reset during animation if desired
    const prevPayload = { target: activeTarget, ...transform };
    setActiveTarget(null);
    setIsZoomed(false);
    setIsAnimating(true);
    setTransform({ scale: 1, dx: 0, dy: 0 });
    attachTransitionEnd(prevPayload);
  }, [activeTarget, transform, attachTransitionEnd, isAnimating]);

  // Right-click handling with lock: when zoomed, right-click resets; otherwise zoom
  const onContextMenu = useCallback(
    (e) => {
      const containerEl = containerRef.current;
      if (!containerEl) return;

      const targetEl = e.target.closest(".zoomTarget");

      // Only intercept if the click is inside the container
      if (targetEl && containerEl.contains(targetEl)) {
        e.preventDefault();

        if (isZoomed || isAnimating) {
          // While zoomed/animating, right-click acts as deterministic reset
          resetZoom();
        } else {
          applyTransform(targetEl);
        }
      }
    },
    [applyTransform, resetZoom, isZoomed, isAnimating]
  );

  const onKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") {
        resetZoom();
      }
    },
    [resetZoom]
  );

  // Optional: click on the container's empty area to reset
  const onBackgroundClick = useCallback(
    (e) => {
      if (!isZoomed && !isAnimating) return;
      if (e.target === containerRef.current) {
        resetZoom();
      }
    },
    [isZoomed, isAnimating, resetZoom]
  );

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: "relative",
        overflow: "hidden",
        // Stability hints: isolate stacking and painting to avoid ancestor interference
        isolation: "isolate",
        width: "100%", height: "100%",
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
