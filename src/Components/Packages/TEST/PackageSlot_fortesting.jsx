import React, { useRef, useEffect } from 'react';
import { usePackageContext } from "../PackageController/PackageController";
import Package_fortesting from "./Package_fortesting";
import { useDebugContext } from "../../Debug/Debug";

const PackageSlot_fortesting = ({ slotId, slotSize, initialPackageId }) => {
  const { addError } = useDebugContext();
  const { slotAssignments, dataById, hoverTarget, setHoverTarget, registerSlot, dragging } = usePackageContext();
  // const [currentPackageId, setCurrentPackageId] = useState(
  //   initialPackage ? String(initialPackage.id) : null
  // );
  const slotRef = useRef(null);

  useEffect(() => {
    registerSlot(slotId, "slot", slotSize, initialPackageId, PACKAGE_STYLESIZE, PERSPECTIVE_VIEW);
  }, [slotId, initialPackageId]);

  //const packageIdInSlot = findPackageInSlot(locationById, slotId);
  const packageIdInSlot = slotAssignments[slotId]?.packageId || null;

  useEffect(() => {
  if (
    slotAssignments[slotId]?.packageId &&
    (!packageIdInSlot || !dataById.get(packageIdInSlot))
  ) {
    addError(`Package${slotAssignments[slotId]?.packageId} not found`, `PackageSlot${slotId}`);
  }
}, [slotAssignments, slotId, packageIdInSlot, dataById]);

  //if (slotAssignments[slotId]?.packageId && (!packageIdInSlot || !dataById.get(packageIdInSlot))) addError(`Package ${slotAssignments[slotId]?.packageId} not found`, "PackageSlot");

   //console.log(slotAssignments, dataById, slotId, slotSize, initialPackageId, packageIdInSlot);


  // useEffect(() => {
  //   setCurrentPackageId(initialPackage ? String(initialPackage.id) : null);
  // }, [initialPackage?.id]);

  // const currentPackage = useMemo(
  //   () => (currentPackageId ? getPackageById(currentPackageId) : null),
  //   [currentPackageId, getPackageById]
  // );

  // console.log(slotId, slotSize, initialPackage, currentPackage, currentPackageId, getPackageById(currentPackageId));

  const PERSPECTIVE_VIEW = 1.0;
  const PACKAGE_STYLESIZE = "0.2rem";

  const onMouseEnter = () => {
    // Valid only if empty and currently dragging
    const isEmpty = !packageIdInSlot;
    if (isEmpty || dragging?.id === packageIdInSlot) {
      setHoverTarget({ type: 'slot', slotSize, slotId,  packageStyleSize: PACKAGE_STYLESIZE, perspectiveView: PERSPECTIVE_VIEW});
    }
  };

  const onMouseLeave = () => {
    if (hoverTarget?.type === 'slot' && hoverTarget.slotId === slotId) {
      setHoverTarget(null);
    }
  };

  // Note: initialPackageId is used by controller to seed state; slot itself is stateless.

  //console.log(packageIdInSlot);
  return (
    <div
      ref={slotRef}
      className="packageSlot"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{ pointerEvents: dragging ? "all" : "", display: "flex", justifyContent: "center", alignItems: "end", width: "100%", height: "100%", backgroundColor: "0"}}
    >
      {packageIdInSlot && (dragging?.id !== packageIdInSlot) ? (
        <div>
        <Package_fortesting
          styleSize={PACKAGE_STYLESIZE}
          packageData={dataById.get(packageIdInSlot)}
          view={PERSPECTIVE_VIEW}
        /></div>
      ) : (
        <div className="empty-slot"></div>
      )}
    </div>
  );
};
PackageSlot_fortesting.displayName = 'PackageSlot';
export default PackageSlot_fortesting;