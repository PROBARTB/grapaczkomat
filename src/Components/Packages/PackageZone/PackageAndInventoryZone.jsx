// PackageAndInventoryZone.jsx
import React, { useState, useRef, useEffect, useCallback, memo } from "react";
import { isPointInsideRect } from "../../../utils";

import Package from "../Package/Package";
import InventoryItem from "../../Inventory/InventoryItem/InventoryItem";
import { usePackageDraggingContext, usePackagesContext, usePackagesProviderContext } from "../../Providers/PackagesProvider";
import { useInventoryProviderContext, useItemsContext, useSelectedItemContext } from "../../Providers/InventoryProvider";
import { useInteractionsProviderContext } from "../../Providers/InteractionsProvider";

const PackageAndInventoryZone = ({ zoneId, initialItems, children }) => {
  const { setHover, unsetHover } = useInteractionsProviderContext();
  const { getSlot: getPackageSlot, registerSlot: packageRegisterSlot } = usePackagesProviderContext();
  const packages = usePackagesContext();
  const packageDragging = usePackageDraggingContext();
  const { getSlot: getItemSlot, registerSlot: inventoryRegisterSlot } = useInventoryProviderContext();
  const items = useItemsContext();
  const inventorysSelectedItem = useSelectedItemContext();

  const zoneRef = useRef(null);

  const hoveredRef = useRef(false);
  const isHovered = () => hoveredRef.current;

  const PACKAGE_PERSPECTIVE_VIEW = 0.4;
  const PACKAGE_STYLESIZE = "0.3rem";
  const ITEM_PERSPECTIVE_VIEW = 0.7;
  const ITEM_STYLESIZE = "0.3rem";

  useEffect(() => {
    packageRegisterSlot(zoneId, "zone", "ZONE", [], PACKAGE_STYLESIZE, PACKAGE_PERSPECTIVE_VIEW, isHovered, zoneRef);
    inventoryRegisterSlot(zoneId, "zone", "ZONE", initialItems, ITEM_STYLESIZE, ITEM_PERSPECTIVE_VIEW, isHovered, zoneRef);
  }, [zoneId]);

  const onMouseMove = useCallback((e) => {
    const rect = zoneRef.current.getBoundingClientRect();
    if (isPointInsideRect(e.clientX,e.clientY,rect)) return;

    hoveredRef.current = false;
    unsetHover(zoneId);
    
    document.removeEventListener("mousemove", onMouseMove);
  }, [zoneId]);

  const onMouseEnter = useCallback(() => {
    hoveredRef.current = true;
    setHover({ type: ["packageZone", "itemZone"], id: zoneId, data: { slotSize:"ZONE", _el: zoneRef, packageStyleSize: PACKAGE_STYLESIZE, itemStyleSize: ITEM_STYLESIZE, packagePerspectiveView: PACKAGE_PERSPECTIVE_VIEW, itemPerspectiveView: ITEM_PERSPECTIVE_VIEW } });
    //console.log("FEWFEF", { type: ["packageZone", "itemZone"], id: zoneId, data: { slotSize:"ZONE", _el: zoneRef, packageStyleSize: PACKAGE_STYLESIZE, itemStyleSize: ITEM_STYLESIZE, packagePerspectiveView: PACKAGE_PERSPECTIVE_VIEW, itemPerspectiveView: ITEM_PERSPECTIVE_VIEW } })
    
    document.addEventListener("mousemove", onMouseMove);
  }, [zoneId, PACKAGE_STYLESIZE, ITEM_STYLESIZE, PACKAGE_PERSPECTIVE_VIEW, ITEM_PERSPECTIVE_VIEW, onMouseMove, zoneRef]);

  useEffect(() => {
    return () => document.removeEventListener("mousemove", onMouseMove);
  }, [onMouseMove]);

  const packagesInZone = getPackageSlot(zoneId)?.packages || [];
  const inventoryItemsInZone = getItemSlot(zoneId)?.items || [];

  //console.log(packagesInZone);
  return (
    <div
      ref={zoneRef}
      style={{ position: "relative", width: "100%", height: "100%", backgroundColor: "none" }}>
      <div
        onMouseEnter={onMouseEnter}
        style={{ zIndex: "0", position: "absolute", top: "0", left: "0", width: "100%", height: "100%", backgroundColor: "none"}}/>
      
      {packagesInZone.map((p) => {
        if (packageDragging?.id !== p.packageId) return (
          <div key={`package-${p.packageId}`} style={{ position: "absolute", left: p.x, top: p.y, transform: "translate(-50%, -50%)" }}>
            <Package
              styleSize={PACKAGE_STYLESIZE}
              view={PACKAGE_PERSPECTIVE_VIEW}
              packageData={packages.get(p.packageId)}
              actions={["beginDrag", "allowWeighing", "contextMenu"]}
            />
          </div>
        );
      })}

      {inventoryItemsInZone.map((i) => {
        if (inventorysSelectedItem?.id !== i.itemId) return (
          <div key={`item-${i.itemId}`} style={{ position: "absolute", left: i.x, top: i.y, transform: "translate(-50%, -50%)" }}>
            <InventoryItem
              styleSize={ITEM_STYLESIZE}
              view={ITEM_PERSPECTIVE_VIEW}
              id={i.itemId}
              type={items[i.itemId].type}
              props={items[i.itemId].props}
            />
          </div>
        );
      })}

      {children}
    </div>
  );
};

PackageAndInventoryZone.displayName = "PackageAndInventoryZone";
export default memo(PackageAndInventoryZone);
