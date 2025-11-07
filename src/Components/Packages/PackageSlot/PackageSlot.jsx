import React, { useRef, useEffect, useState } from 'react';
import { usePackageContext } from "../PackageController/PackageController";
import Package from '../Package/Package';
import { useDebugContext } from '../../Debug/Debug'; 
import { usePackageDraggingContext, usePackagesContext, usePackagesProviderContext } from '../../Providers/PackagesProvider';
import { useInteractionsProviderContext } from '../../Providers/InteractionsProvider';

const PackageSlot = ({ slotId, slotSize, initialPackageId }) => {
  const { addError } = useDebugContext();

  const { setHover, unsetHover } = useInteractionsProviderContext();
  const { registerSlot, getSlot } = usePackagesProviderContext();
  const packages = usePackagesContext();
  const dragging = usePackageDraggingContext();
  // const [currentPackageId, setCurrentPackageId] = useState(
  //   initialPackage ? String(initialPackage.id) : null
  // );
  const slotRef = useRef(null);

  const hoveredRef = useRef(false);
  const isHovered = () => hoveredRef.current;

  useEffect(() => {
    registerSlot(slotId, "slot", slotSize, initialPackageId, PACKAGE_STYLESIZE, PERSPECTIVE_VIEW, isHovered, slotRef);
  }, [slotId, initialPackageId]);

  //const packageIdInSlot = findPackageInSlot(locationById, slotId);
  //const packageIdInSlot = slotAssignments[slotId]?.packageId || null;
  const packageIdInSlot = getSlot(slotId)?.packageId;

  useEffect(() => {
    if ( packageIdInSlot && !packages.get(packageIdInSlot))
      addError(`Package ${packageIdInSlot} not found`, `PackageSlot${slotId}`);
  }, [slotId, packageIdInSlot, packages]);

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

  const PERSPECTIVE_VIEW = 1;
  const PACKAGE_STYLESIZE = "0.2rem";

  const onMouseEnter = () => {
    hoveredRef.current = true;
    const isEmpty = !packageIdInSlot;
    if (isEmpty || dragging?.id === packageIdInSlot) {
      setHover({ type: ["packageSlot", "itemSlot"], id: slotId, data: { slotSize, packageStyleSize: PACKAGE_STYLESIZE, packagePerspectiveView: PERSPECTIVE_VIEW, itemPerspectiveView: PERSPECTIVE_VIEW, _el: slotRef } });
    }
  };

  const onMouseLeave = () => {
    hoveredRef.current = false;
    unsetHover(slotId);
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
        <Package
          styleSize={PACKAGE_STYLESIZE}
          packageData={packages.get(packageIdInSlot)}
          view={PERSPECTIVE_VIEW}
          actions={["beginDrag"]}
        /></div>
      ) : (
        <div className="empty-slot"></div>
      )}
    </div>
  );
};
PackageSlot.displayName = 'PackageSlot';
export default PackageSlot;