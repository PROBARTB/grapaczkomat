import React, { useMemo, useState, useCallback, useEffect, useRef } from "react";

import "./Paczkomat.css";

import Locker from "../Locker/Locker";
import PaczkomatControlPanel from "../PaczkomatControlPanel/PaczkomatControlPanel";
import { useGameContext } from "../../Providers/GameProvider";

export let useOpenLocker = () => {throw new Error("NOT IMPLEMENTED")};
export let useIsAnyLockerOpen = () => {throw new Error("NOT IMPLEMENTED")};

const Paczkomat = ({ paczkomatData, lockersData, styleSize }) => {

  const { onGameEvent } = useGameContext();

  const [openLockers, setOpenLockers] = useState({});
  const resolversRef = useRef(new Map());

  // WE NEED TO make a function that chcecks compatibility between layout and lockersData
  // and creates a map of coords to lockers
  // if no locker in lockerData create an empty locker object
  // optionally add to locker objects: lockerheight, bgx, bgy precalculated once instead of every time when rendering

  const isAnyLockerOpen = useCallback(() => {
    return Object.values(openLockers).some(v => v === true);
  }, [openLockers]);

  const openLocker = useCallback((lockerNumber, source = "unknown") => {
    const lockerData = lockersData.find((l) => l.number === lockerNumber);
    if (!lockerData) return { result: { success: false, msg: "not found" }, resolveOnClose: Promise.resolve()};

    setOpenLockers((prev) => ({ ...prev, [lockerNumber]: true }));

    if (lockerData.type === "bomb") {
      onGameEvent?.({ type: "bombExplosion", lockerNumber });
      return { result: { success: true, msg: "bomb" }, resolveOnClose: Promise.resolve() };
    }

    // promise that will be resolved on locker close
    return {
      result: { success: true},
      resolveOnClose: new Promise((resolve) => {
        resolversRef.current.set(lockerNumber, resolve);
      })
    };
  }, [lockersData, onGameEvent]);

  useEffect(() => {
    for (const [lockerNumber, resolve] of resolversRef.current.entries()) {
      if (!openLockers[lockerNumber]) {
        resolve();
        resolversRef.current.delete(lockerNumber);
      }
    }
  }, [openLockers]);

  useEffect(() => {
    useOpenLocker = openLocker;
    useIsAnyLockerOpen = isAnyLockerOpen;
  }, [openLocker, isAnyLockerOpen]);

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
                <Locker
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
                <PaczkomatControlPanel
                    lockersData={lockersData}
                    // openLocker={openLocker}
                  />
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
                <PaczkomatControlPanel
                    lockersData={lockersData}
                    openLocker={openLocker}
                  />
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

export default Paczkomat;
