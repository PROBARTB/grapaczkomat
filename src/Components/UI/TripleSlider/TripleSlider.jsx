import React from "react";
import "./TripleSlider.css";

/**
 * TripleSlider
 * Controlled two-handle slider that splits into 3 segments.
 *
 * Props:
 * - min: number
 * - max: number
 * - values: [low, high] (controlled)
 * - onChange: (next: [low, high]) => void
 * - step?: number
 */
export default function TripleSlider({
  min = 0,
  max = 100,
  values,
  onChange,
  step = 1,
}) {
  const [low, high] = values;

  const clamp = (v) => Math.min(Math.max(v, min), max);

  const handleLowChange = (e) => {
    const nextLow = clamp(Number(e.target.value));
    onChange([Math.min(nextLow, high), high]); // allow overlap
  };

  const handleHighChange = (e) => {
    const nextHigh = clamp(Number(e.target.value));
    onChange([low, Math.max(nextHigh, low)]); // allow overlap
  };

  const pct = (v) => ((v - min) / (max - min)) * 100;

  return (
    <div className="triple-slider">
      <div className="slider">
        <div className="slider__segment slider__segment--left" style={{ width: `${pct(low)}%` }} />
        <div
          className="slider__segment slider__segment--middle"
          style={{ left: `${pct(low)}%`, width: `${pct(high) - pct(low)}%` }}
        />
        <div
          className="slider__segment slider__segment--right"
          style={{ left: `${pct(high)}%`, width: `${100 - pct(high)}%` }}
        />
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={low}
        onChange={handleLowChange}
        className="range range--low"
      />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={high}
        onChange={handleHighChange}
        className="range range--high"
      />
    </div>
  );
}
