import React, { useCallback, useMemo, useRef, useState } from "react";
// import "./ZoomContainer.css";

/**
 * ZoomContainer
 * - Applies an animated CSS transform to a single content layer to zoom the entire container.
 * - Right-click (contextmenu) on any descendant with class "zoomTarget" triggers zoom.
 * - Centers the target and guarantees padding P on the limiting axis (≥ P on the other).
 * - Uses transform-origin: top left and orders transforms as scale(s) then translate(dx, dy),
 *   so the effective mapping is T(x, y) = (s * x + dx, s * y + dy), exactly as derived.
 */
export default function ZoomContainer({
  children,
  padding = 40,              // P: desired padding inside the container
  transitionMs = 280,         // animation duration
  easing = "ease-in-out",     // CSS easing
  className = "",             // optional class for the container
  style = {},                 // optional inline styles for the container
  onZoomStart,                // optional callback({ target, scale, dx, dy })
  onZoomEnd,                  // optional callback({ target, scale, dx, dy })
}) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);

  // Transform state
  const [transform, setTransform] = useState({ scale: 1, dx: 0, dy: 0 });
  const [isZoomed, setIsZoomed] = useState(false);
  const [activeTarget, setActiveTarget] = useState(null);

  // Memoized style for the content layer
  const contentStyle = useMemo(() => {
    const { scale, dx, dy } = transform;
    return {
      transformOrigin: "top left",
      // IMPORTANT: order is scale(...) then translate(...).
      // CSS composes transforms right-to-left, so this yields:
      // translate( scale( pos ) ) = s*pos + (dx, dy), which matches our model.
      transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
      transition: `transform ${transitionMs}ms ${easing}`,
      willChange: "transform",
    };
  }, [transform, transitionMs, easing]);

  // Compute zoom transform for a given target
  const computeTransformForTarget = useCallback(
    (targetEl) => {
      if (!containerRef.current || !targetEl) return null;

      // Measure container and target using bounding rects
      const containerRect = containerRef.current.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();

      const Wc = containerRect.width;
      const Hc = containerRect.height;

      // Guard for impossible padding
      if (Wc <= 2 * padding || Hc <= 2 * padding) {
        return {
          scale: 1,
          dx: 0,
          dy: 0,
          reason: "Container too small for requested padding",
        };
      }

      const Wt = targetRect.width;
      const Ht = targetRect.height;

      // Convert target position to container-local coordinates
      const xt = targetRect.left - containerRect.left;
      const yt = targetRect.top - containerRect.top;

      // Candidate scales to satisfy padding in each axis
      const sx = (Wc - 2 * padding) / Wt;
      const sy = (Hc - 2 * padding) / Ht;
      const s = Math.min(sx, sy);

      // Centers
      const Cx = Wc / 2;
      const Cy = Hc / 2;
      const Tcx = xt + Wt / 2;
      const Tcy = yt + Ht / 2;

      // Translation to place the scaled target center at the container center:
      // s * (Tcx, Tcy) + (dx, dy) = (Cx, Cy)  =>  dx = Cx - s*Tcx; dy = Cy - s*Tcy
      const dx = Cx - s * Tcx;
      const dy = Cy - s * Tcy;

      return { scale: s, dx, dy };
    },
    [padding]
  );

  // Apply a computed transform
  const applyTransform = useCallback(
    (targetEl) => {
      const result = computeTransformForTarget(targetEl);
      if (!result) return;

      const { scale, dx, dy, reason } = result;

      // If we cannot satisfy padding due to container constraints, keep as-is
      if (reason) {
        // Optional: you could surface this via a custom event or console.warn.
        return;
      }

      setActiveTarget(targetEl);
      setIsZoomed(true);
      setTransform({ scale, dx, dy });
      onZoomStart?.({ target: targetEl, scale, dx, dy });

      // Listen for transition end to notify
      const content = contentRef.current;
      if (content) {
        const handler = (evt) => {
          if (evt.propertyName === "transform") {
            onZoomEnd?.({ target: targetEl, scale, dx, dy });
            content.removeEventListener("transitionend", handler);
          }
        };
        content.addEventListener("transitionend", handler);
      }
    },
    [computeTransformForTarget, onZoomStart, onZoomEnd]
  );

  // Reset zoom
  const resetZoom = useCallback(() => {
    const content = contentRef.current;
    const prev = transform;
    setIsZoomed(false);
    setActiveTarget(null);
    setTransform({ scale: 1, dx: 0, dy: 0 });

    if (content) {
      const handler = (evt) => {
        if (evt.propertyName === "transform") {
          onZoomEnd?.({ target: activeTarget, scale: prev.scale, dx: prev.dx, dy: prev.dy });
          content.removeEventListener("transitionend", handler);
        }
      };
      content.addEventListener("transitionend", handler);
    }
  }, [transform, onZoomEnd, activeTarget]);

  // Event delegation: right-click to zoom on closest .zoomTarget
  const onContextMenu = useCallback(
    (e) => {
      const containerEl = containerRef.current;
      if (!containerEl) return;

      // Find the closest descendant with class "zoomTarget"
      const targetEl = e.target.closest(".zoomTarget");
      if (targetEl && containerEl.contains(targetEl)) {
        e.preventDefault(); // prevent native context menu only for zoom targets
        applyTransform(targetEl);
      }
    },
    [applyTransform]
  );

  // Optional: ESC to reset
  const onKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape" && isZoomed) {
        resetZoom();
      }
    },
    [isZoomed, resetZoom]
  );

  // Optional: click on empty space to reset (do not block normal interactions)
  const onBackgroundClick = useCallback(
    (e) => {
      // Only reset when clicking directly on the container (not on its children)
      // and only if currently zoomed.
      if (!isZoomed) return;
      if (e.target === containerRef.current) {
        resetZoom();
      }
    },
    [isZoomed, resetZoom]
  );

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: "relative",
        overflow: "hidden",    // Contain the transformed content
        touchAction: "none",   // Avoid pinch-zoom conflicts
        ...style,
      }}
      onContextMenu={onContextMenu}
      onKeyDown={onKeyDown}
      onClick={onBackgroundClick}
      tabIndex={0} // enable keyboard events
    >
      <div
        ref={contentRef}
        style={contentStyle}
        // Ensure transforms are applied relative to the container's top-left
      >
        {children}
      </div>
    </div>
  );
}
