import React, { useState, useRef, useEffect } from "react";
import DebugInfoLocker from "../../Debug/DebugInfoLocker";
import { useDebugContext } from "../../Debug/Debug";
import { useGameDataContext } from "../../Providers/GameProvider";
import "./Locker.css";

import DebugInfoPuzzle from "../../Debug/DebugInfoPuzzle";
import PackageSlot from "../../Packages/PackageSlot/PackageSlot";
import { useCursorFreeContext, useInteractionsProviderContext } from "../../Providers/InteractionsProvider";


const Locker = ({ locker, isOpen, onClose, styleVars }) => {

  // const slotId = locker ? `locker:${locker.number}` : null;
  const slotId = locker ? `locker:${locker.coords.row}${locker.coords.col}` : null;
  const slotSize = locker?.size || "l"; // default to large if unspecified

  
  const { setHover, unsetHover  } = useInteractionsProviderContext();
  const cursorFree = useCursorFreeContext();
  const { setCursorFree } = useInteractionsProviderContext();
  const { debugLockers, debugPuzzles, addError } = useDebugContext();
  const { puzzlesData } = useGameDataContext();
  const puzzles = locker?.puzzleIDs ? puzzlesData.filter(puzzle => locker.puzzleIDs.includes(puzzle.id)) : [];

  //const thisPackage = locker?.packageID ? packagesData.find((p) => p.id === locker.packageID) : null;

  if (locker?.puzzleIDs && !puzzles) addError("Puzzles not found", "Locker");

  const [rotation, setRotation] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef(0);
  const startRotation = useRef(0);

  const minAngle = -1 * Math.floor(Math.random() * (40 - 20) + 20);

  useEffect(() => {
    if (isOpen) {
      setRotation(minAngle); 
    } else {
      setRotation(0);
    }
  }, [isOpen]);

  const handleMouseDown = (e) => {
    if (!cursorFree.current) return;
    if (e.button !== 0) return; // LMB
    if (!isOpen) return;
    setCursorFree(false);
    setIsDragging(true);
    startX.current = e.clientX;
    startRotation.current = rotation;
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const deltaX = e.clientX - startX.current;
    let newRotation = startRotation.current - deltaX * 0.5; // sensitivity
    newRotation = Math.max(-110, Math.min(0, newRotation)); // clamp
    setRotation(newRotation);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setCursorFree(true);
    if (rotation > minAngle) {
      onClose?.(); // trigger close if nearly shut
    }
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    } else {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, rotation]);


  // Exposing data as a hover target for items to cause interaction
  const onMouseEnter = () => {
    //if (!selectedItem) return;
    setHover({ type: ["locker"], id: `${locker?.coords.row}${locker?.coords.col}`, data: { lockerNumber: locker?.number }});
  };
  const onMouseLeave = () => {
    unsetHover(`${locker?.coords.row}${locker?.coords.col}`)
  };

  return (
    <div
      className="locker zoomTarget"
      style={styleVars}
    >
      {debugLockers && <DebugInfoLocker locker={locker} isOpen={isOpen}/>}
      <div
        className="door"
        style={{ transform: `rotateY(${rotation}deg)`, cursor: `${isOpen && cursorFree ? "e-resize" : ""}`}}
        onMouseDown={handleMouseDown}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        <div className="front"></div>
        <div className="back"></div>
      </div>
      <div className="inside">
        {isOpen && (
          <>
            {/* Puzzle(s) */}
            <div className="puzzlesContainer zoomTarget">
              {debugPuzzles && <DebugInfoPuzzle puzzles={puzzles}/>}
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
                <PackageSlot slotId={slotId} slotSize={slotSize} initialPackageId={locker?.packageID} />
              </div>
            )}
          </>
        )}
      </div>

    </div>
  );
};

export default Locker;

