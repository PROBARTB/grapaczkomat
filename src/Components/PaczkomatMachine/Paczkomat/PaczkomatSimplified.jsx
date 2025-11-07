import React, { useMemo, useState, useCallback, useEffect, useRef } from "react";

import "./Paczkomat.css";

import LockerSimplified from "../Locker/LockerSimplified";
import PaczkomatControlPanel from "../PaczkomatControlPanel/PaczkomatControlPanel";
import { useGameContext } from "../../Providers/GameProvider";

const PaczkomatSimplified = ({ paczkomatData, lockersData, styleSize, styleGap }) => {

  const [openLockers, setOpenLockers] = useState({});
  const resolversRef = useRef(new Map());

  // WE NEED TO make a function that chcecks compatibility between layout and lockersData
  // and creates a map of coords to lockers
  // if no locker in lockerData create an empty locker object
  // optionally add to locker objects: lockerheight, bgx, bgy precalculated once instead of every time when rendering


  useEffect(() => {
    for (const [lockerNumber, resolve] of resolversRef.current.entries()) {
      if (!openLockers[lockerNumber]) {
        resolve();
        resolversRef.current.delete(lockerNumber);
      }
    }
  }, [openLockers]);

  const closeLocker = useCallback((lockerNumber, source = "unknown") => {
    const lockerData = lockersData.find((l) => l.number === lockerNumber);
    if (!lockerData) return { success: false, msg: "not found" };

    setOpenLockers((prev) => ({ ...prev, [lockerNumber]: false }));
    return { success: true };
  }, [lockersData]);


  const itemsMap = {
    "controlColumnNew": { height: 18, type: "control" },
    "controlPanel": { height: 5, type: "control" },
    "l": { height: 4, type: "locker" },
    "m": { height: 2, type: "locker" },
    "s": { height: 1, type: "locker" }
  };
  const getH = (item) => {
    return typeof item === "number" ? item : itemsMap[item].height;
  }
  const lockerWidth = 4.2;
  const layout = paczkomatData.layout;
  const width = layout.length * lockerWidth;
  const height = layout[0].reduce((sum, item) => sum + getH(item), 0);   

  return (
    <div
      className="paczkomat"
      style={{
        "--_gap": styleGap,
        "--_size": styleSize,
        "--_width": width,
        "--_height": height,
        "--_locker-width": lockerWidth,
        "--_texture": `url(${paczkomatData.texture})`,
      }}
    >
      {layout.map((col, ci) => (
        <div key={ci} className="column">
          {col.map((item, ri) => {
            const hi = layout[ci].slice(0, ri).reduce((sum, item) => sum + getH(item), 0);

            if (typeof item === "number" || itemsMap[item].type === "locker") {
              const lockerData = lockersData.find((l) => l.coords.col === ci && l.coords.row === ri);
              return (
                <LockerSimplified
                  key={`${ri}${ci}`}
                  locker={lockerData}
                  isOpen={!!openLockers[lockerData?.number ? lockerData.number : `${ri}${ci}`]}
                  onClose={() => closeLocker(lockerData.number || `${ri}${ci}`)}
                  styleVars={{
                    "--_locker-height": getH(item),
                    "--_bg-x": ci * lockerWidth,
                    "--_bg-y": hi,
                  }}
                />
              );
            } else if (item === "controlColumnNew") { return (
              <div
                key={`${ri}${ci}`}
                className="controlColumnNew"
                style={{
                  "--_bg-x": ci * lockerWidth,
                  "--_bg-y": 0,
                }}
              >
                {/* <PaczkomatControlPanel
                    lockersData={lockersData}
                    // openLocker={openLocker}
                  /> */}
              </div>
            )} else if (item === "controlPanel") { return (
              <div
                key={`${ri}${ci}`}
                className="controlPanel"
                style={{
                  "--_bg-x": ci * lockerWidth,
                  "--_bg-y": hi,
                }}
              >
                {/* <PaczkomatControlPanel
                    lockersData={lockersData}
                    openLocker={() => {}}
                  /> */}
              </div>
            )} else { return (
              <div>ERROR: unrecognized layout item</div>
            )}
          })}
        </div>
      ))}
    </div>
  );
};

export default PaczkomatSimplified;
