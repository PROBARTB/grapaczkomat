import React, { useEffect, useRef } from "react";
import bwipjs from "bwip-js";
import JsBarcode from "jsbarcode";

export default function VisualCode({ type, data, width = "100%", height = "100%" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    // || !/^\d{10}$/.test(data)

    const TYPES_MAP = {
      dataMatrix: {bcid:"datamatrix"},
      barcode: {bcid:"code128"},
    }

    try {
      bwipjs.toCanvas(canvas, {
        bcid: TYPES_MAP[type].bcid,       // typ kodu
        text: data,             // dane do zakodowania
        scale: 3,                 // skala (rozmiar pikseli)
        width: 60,              // wysokość (dla 1D, tu ignorowane)
        includetext: false,       // bez tekstu pod kodem
        padding: 0                // margines
      });
    } catch (e) {
      console.error("ERROR:", e);
    }
  }, [data]);

  return (
      <canvas ref={canvasRef} style={{ width: width, height: height }} />
  );
}