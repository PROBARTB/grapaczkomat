import React from "react";
import "./PackageViewTEST.css";

function PackageViewTEST({
  shape = "box", // "box" | "wrapped" | "envelope"
  material = "grey_cardboard",
  tapeColor = "brown", // "transparent" | "brown" | "white" | "red"
  width = "200px",       // szerokość paczki (wspólna oś X)
  height = "200px",      // wysokość frontu
  depth = "100px",        // "głębokość" topu
  view = 0.3        // 0..1 — współczynnik widoku
}) {
  // Clamp view i export wymiarów jako CSS variables:
  const v = Math.max(0, Math.min(1, view));
  const style = {
    "--width": `${width}`,
    "--height": `${height}`,
    "--depth": `${depth}`,
    "--view": v
  };

  const className = [
    "PackageViewTEST pkgScene",
    `shape-${shape}`,
    `mat-${material}`,
    `tape-${tapeColor}`
  ].join(" ");

  return (
    <div className={className} style={style}>
        { shape === "box" && (
            <>
                <div className="pkgTop">
                    <div className="mat">
                        <div className="tape" />
                    </div>
                </div>
                <div className="pkgFront">
                    <div className="mat">
                        <div className="tape" />
                    </div>
                </div>
            </>
        )}
        { shape === "wrapped" && (
            <>
                <div className="pkgTop">
                    <div className="mat">
                        <div className="tape" />
                    </div>
                </div>
                <div className="pkgFront">
                    <div className="mat">
                        <div className="tape" />
                    </div>
                </div>
            </>
        )}
        { shape === "envelope" && (
            <>
                <div className="pkgTop">
                    <div className="mat">
                        <div className="tape" />
                    </div>
                </div>
                <div className="pkgFront">
                    <div className="mat">
                        <div className="tape" />
                    </div>
                </div>
            </>
        )}


    </div>
  );
}

export default PackageViewTEST;
