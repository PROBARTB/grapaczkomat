import React, { useState, useRef, useEffect } from "react";

import "./Locker.css";


const LockerSimplified = ({ locker, isOpen = false, styleVars }) => {

  // const slotId = locker ? `locker:${locker.number}` : null;
  const slotId = locker ? `locker:${locker.coords.row}${locker.coords.col}` : null;
  const slotSize = locker?.size || "l"; // default to large if unspecified


  return (
    <div
      className="locker zoomTarget"
      style={styleVars}
    >
      <div
        className="door"
        style={{ transform: `rotateY(${0}deg)`}}
      >
        <div className="front"></div>
        <div className="back"></div>
      </div>
      <div className="inside">
        {isOpen && (
          <>
            {/* Puzzle(s) */}
            <div className="puzzlesContainer zoomTarget">
              {puzzles.map((puzzle, i) => (
                  <div key={i} className="puzzle">
                    <div className="puzzlePrompt">{puzzle.prompt}</div>
                    <div className="puzzleHint">{puzzle.hint}</div>
                  </div>
                )
              )}
            </div>

            {locker.packageID && (
              <div style={{pointerEvents: "none", position: "absolute", bottom: "calc(var(--_size) / -4)", left: "0", width: "100%", height: "100%"}}>
              </div>
            )}
          </>
        )}
      </div>

    </div>
  );
};

export default LockerSimplified;

