import React, { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

export default function Barcode({ data, type = "CODE128", width = "100%", height = "100", options = {} }) {
  const svgRef = useRef(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    // clear previous
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    if (!data || !/^\d{10}$/.test(data)) {
      const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("x", "10");
      t.setAttribute("y", "30");
      t.setAttribute("fill", "red");
      t.textContent = "NO DATA PROVIDED";
      svg.appendChild(t);
      return;
    }

    try {
      JsBarcode(svg, data, {
        type,
        displayValue: true,
        displayValue: false,
        fontSize: 16,
        height: height,
        width: width,
        margin: 0,
        ...options
      });
    } catch (err) {
      const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("x", "10");
      t.setAttribute("y", "30");
      t.setAttribute("fill", "red");
      t.textContent = "ERROR WHILE GENERATING";
      svg.appendChild(t);
    }
  }, [data, type, options]);

  return <svg ref={svgRef} width={width} height={height} role="img" aria-label={`Barcode ${data || ""}`} />;
}