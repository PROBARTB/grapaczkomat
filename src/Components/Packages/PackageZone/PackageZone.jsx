// PackageZone.jsx
// This component won't work - it needs refactoring to be as the newer PackageAndInventoryZone.jsx

import React, { useMemo, useState, useRef, useEffect, useCallback } from "react";
import { usePackageContext } from "../PackageController/PackageController";
import Package from "../Package/Package";
import { isPointInsideRect } from "../../../utils";

const PackageZone = ({ zoneId, children }) => {
  const { slotAssignments, dataById, hoverTarget, setHoverTarget, registerSlot, dragging } = usePackageContext();
  const zoneRef = useRef(null);

  const [hovered, setHovered] = useState(false);

  const hoveredRef = useRef(false);
  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);
  const isHovered = () => hoveredRef.current;

  useEffect(() => {
    registerSlot(zoneId, "zone", "ZONE", null, PACKAGE_STYLESIZE, PERSPECTIVE_VIEW, isHovered, zoneRef);
  }, [zoneId]);

  const PERSPECTIVE_VIEW = 0.4;
  const PACKAGE_STYLESIZE = "0.3rem";

  // Ref z aktualną wartością hoverTarget
  const hoverTargetRef = useRef(null);
  useEffect(() => {
    hoverTargetRef.current = hoverTarget;
  }, [hoverTarget]);

  const onMouseMove = useCallback((e) => {
    const rect = zoneRef.current.getBoundingClientRect();
    if (isPointInsideRect(e.clientX, e.clientY, rect)) return;

    setHovered(false);

    const current = hoverTargetRef.current;
    if (current?.type === "zone" && current.zoneId === zoneId) {
      setHoverTarget(null);
    }

    document.removeEventListener("mousemove", onMouseMove);
  }, [zoneId]);

  const onMouseEnter = useCallback((e) => {
    setHovered(true);
    setHoverTarget({
      type: "zone",
      slotSize: "ZONE",
      zoneId,
      _el: zoneRef.current,
      packageStyleSize: PACKAGE_STYLESIZE,
      perspectiveView: PERSPECTIVE_VIEW,
    });

    document.addEventListener("mousemove", onMouseMove);
  }, [zoneId, PACKAGE_STYLESIZE, PERSPECTIVE_VIEW, onMouseMove]);

  useEffect(() => {
    return () => {
      document.removeEventListener("mousemove", onMouseMove);
    };
  }, [onMouseMove]);

  // const onMouseLeave = (e) => {
  //   const rect = zoneRef.current.getBoundingClientRect();
  //   if (isPointInsideRect(e.clientX, e.clientY, rect)) return;
  //   setHovered(false);
  //   if (hoverTarget?.type === 'zone' && hoverTarget.zoneId === zoneId) {
  //     setHoverTarget(null);
  //   }
  // };

  // const packagesInZone = Object.entries(locationById)
  //   .filter(([id, loc]) => loc.type === 'zone' && loc.zoneId === zoneId);
  const packagesInZone = slotAssignments[zoneId]?.packages || [];
  //packagesInZone.map((packageId, x, y) => {console.log(packageId, x, y)});

  return (
    <div
      ref={zoneRef}
      // onMouseLeave={onMouseLeave}
      style={{position: "relative", width: "100%", height: "100%", backgroundColor: "#552255ff"}}
    >
      {1 == 1 && (<div onMouseEnter={onMouseEnter}  style={{zIndex: "0", position: "absolute", top: "0", left: "0", width: "100%", height: "100%", backgroundColor: "#725a72ff"}}/>)}
      
      {packagesInZone.map((p) => { if(dragging?.id !== p.packageId) return (
        <div key={p.packageId} style={{ position: 'absolute', left: p.x, top: p.y, transform: "translate(-50%, -50%)"}}>
          <Package
            styleSize={PACKAGE_STYLESIZE}
            packageData={dataById.get(p.packageId)}
            view={PERSPECTIVE_VIEW}
          />
        </div>
      )})}

      {children}
    </div>
  );
};

PackageZone.displayName = 'PackageZone';
export default PackageZone;
