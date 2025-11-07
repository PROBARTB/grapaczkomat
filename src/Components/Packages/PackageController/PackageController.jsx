import React, { useMemo, useState, useCallback, useRef, createContext, useContext, useEffect } from 'react';
import { isPointInsideRect, wait } from '../../../utils';
import "./PackageController.css";

import Package from '../Package/Package';
import MiddleMouseController from '../../UI/MiddleMouseController/MiddleMouseController';
import Button from '../../UI/Button/Button';
import { useInventoryProviderContext } from '../../Providers/InventoryProvider';
import { useCursorFreeContext, useHoverTargetContext, useInteractionsProviderContext } from '../../Providers/InteractionsProvider';
import PackagesProvider from '../../Providers/PackagesProvider';
import { useGameContext, useGameDataContext } from '../../Providers/GameProvider';

const PackageContext = createContext(null);
export const usePackageContext = () => useContext(PackageContext);

// Smaller fits into bigger: s < m < l + zone unlimited
const SIZE_ORDER = { S: 1, M: 2, L: 3, ZONE: 10 };

export const canFit = (pkgSize, slotSize) =>  SIZE_ORDER[pkgSize] <= SIZE_ORDER[slotSize];

const PackageController = ({ children }) => {

  const controllerRef = useRef(null);

  const { onGameEvent } = useGameContext();
  const { packagesData, itemsData, winningPackageId } = useGameDataContext();
  const cursorFree = useCursorFreeContext();
  const hoverTarget = useHoverTargetContext();
  const { setCursorFree, setHover } = useInteractionsProviderContext();
  const { createItem } = useInventoryProviderContext();

  // SLOT ASSIGNMENTS
  const [slotAssignments, setSlotAssignments] = useState({});

  const getSlotEntry = (obj, packageId) => Object.entries(obj).find(([k, v]) => 
         v.type === "slot" ? v.packageId === packageId
         : v.type === "zone" ? v.packages.some(i => i.packageId === packageId)
         : false
      );

  const getSlot = (slotId) => slotAssignments[slotId];

  const registerSlot = (slotId, type, slotSize, initialPackageId, packageStyleSize, perspectiveView, isHoveredFn, _el) => {
    setSlotAssignments(prev => {
      if (prev[slotId]) return prev;

      if (type === "slot") return { ...prev, [slotId]: { type, slotSize, packageStyleSize, perspectiveView, packageId: initialPackageId, isHovered: isHoveredFn, _el } };
      if (type === "zone") return { ...prev, [slotId]: { type, slotSize, packageStyleSize, perspectiveView, packages: [], isHovered: isHoveredFn, _el } };
    });
  };


  // PACKAGES
  // map by id
  const packages = useMemo(() => {
    const map = new Map();
    for (const p of packagesData) map.set(p.id, p);
    return map;
  }, []);
  const [openedPackages, setOpenedPackages] = useState(() => ({}));

  const setPackageOpened = useCallback((id, opened) => {
    setOpenedPackages(prev => ({ ...prev, [id]: opened }));
  }, []);

  const openPackage = useCallback((id) => {
    if (openedPackages[id] === true) return;

    if(id === winningPackageId)  console.log("openedWinningPackage")
    if(id === winningPackageId) onGameEvent({ type: "openedWinningPackage"});

    const pkg = packages.get(id);
    if (pkg.lootIds) {
      pkg.lootIds.forEach(lootId => {
        const it = itemsData.find(i => i.id === lootId);
        createItem(it.id, it.type, it.props, it.slotId);
      });
    }
    setPackageOpened(id, true);
  }, [openedPackages, winningPackageId]);


  // DRAGGING
  const [dragging, setDragging] = useState(null);
  const draggingRef = useRef(null); // ref === state for uses that only check with no need to rerender
  useEffect(() => {draggingRef.current = dragging}, [dragging]);
  const draggingElementRef = useRef(null);
  const draggingPos = useRef({x: 0, y:0});

  const beginDrag = useCallback((id, pointerX, pointerY, originRect) => {
     setInspectedPackageId(null)

    const rect = controllerRef.current.getBoundingClientRect();
    const [currentSlotId, currentSlot] = getSlotEntry(slotAssignments, id);

    const slotEl = currentSlot._el.current;
    const slotRect = slotEl.getBoundingClientRect();
    //console.log("BEFORE SETHOVERTARGET", slotEntry, slotAssignments, slotEntry[1].isHovered(), isPointInsideRect(pointerX, pointerY, slotRect));
    if(currentSlot.isHovered() && isPointInsideRect(pointerX, pointerY, slotRect))
      currentSlot.type === "zone" ? 
        setHover({ type: ["packageZone"], id: currentSlotId, data: { slotSize: currentSlot.slotSize, packageStyleSize: currentSlot.packageStyleSize, packagePerspectiveView: currentSlot.perspectiveView, _el: currentSlot._el } })
      : setHover({ type: ["packageSlot"], id: currentSlotId, data: { slotSize: currentSlot.slotSize, packageStyleSize: currentSlot.packageStyleSize, packagePerspectiveView: currentSlot.perspectiveView, _el: currentSlot._el } });
    
    setCursorFree(false);
    setDragging({
      id,
      originRect,
      offsetX: pointerX - originRect.left,
      offsetY: pointerY - originRect.top,
    });
    draggingPos.current = {
      x: pointerX - rect.left,
      y: pointerY - rect.top
    }
  }, [slotAssignments]);

  const onPointerMove = useCallback(e => {
    if (!dragging) return;
    const controllerRect = controllerRef.current.getBoundingClientRect();

    draggingPos.current = {
      x: e.clientX - controllerRect.left,
      y: e.clientY - controllerRect.top
    }

    draggingElementRef.current.style.left = `${draggingPos.current.x}px`;
    draggingElementRef.current.style.top = `${draggingPos.current.y}px`;

  }, [dragging]);

  const endDrag = useCallback((pointerX, pointerY) => {
    if (!dragging) return;
    const { id: draggedPackageId } = dragging;
    setCursorFree(true);

    if (!hoverTarget?.type.includes("packageSlot") && !hoverTarget?.type.includes("packageZone")) {
      setDragging(null);
      return;
    }

    setSlotAssignments(prev => {
      const next = { ...prev };
      const currentSlotEntry = getSlotEntry(prev, draggedPackageId);
      if (!currentSlotEntry) return prev;
      const [currentSlotId, currentS] = currentSlotEntry;

      //if (currentSlotId === hoverTarget.id) return prev;

      // delete from current slot
      if (currentS.type === "slot") {
        next[currentSlotId].packageId = null;
      } else if (currentS.type === "zone") {
        next[currentSlotId].packages = currentS.packages.filter(p => p.packageId !== draggedPackageId);
      }

      if (hoverTarget.type.includes("packageSlot")) {
        const targetSlot = prev[hoverTarget.id];
        if(!targetSlot) return prev;

        const isEmpty = !targetSlot.packageId;
        if (!isEmpty || !canFit(packages.get(draggedPackageId).size, targetSlot.slotSize)) return prev;

        // add to new slot
        next[hoverTarget.id].packageId = draggedPackageId ;

      } else if (hoverTarget.type.includes("packageZone")) {
        const zoneEl = hoverTarget.data._el?.current;
        const zoneRect = zoneEl.getBoundingClientRect();
        const x = pointerX - zoneRect.left;
        const y = pointerY - zoneRect.top;

        // add to new zone
        const targetZone = prev[hoverTarget.id];
        next[hoverTarget.id] = {
          ...targetZone,
          packages: [...targetZone.packages, { packageId: draggedPackageId, x, y }]
         };
      }


      return next;
    });

    setDragging(null);
    //setHoverTarget(null);
  }, [dragging, hoverTarget]);

  const onControllerPointerUp = useCallback(e => {
    endDrag(e.clientX, e.clientY);
  }, [endDrag]);

  const [inspectedPackageId, setInspectedPackageId] = useState(null);
  const [inspectedPackageView, setInspectedPackageView] = useState(0);


  const controllerStates = {
    slotAssignments,
    packages,
    openedPackages,
    dragging,
    draggingRef,
    inspectedPackageId,
  };
  const controllerFunctions = {
    openPackage,
    beginDrag,
    endDrag,
    registerSlot,
    setInspectedPackageId,
    getSlot
  };

  return (
    <div
      ref={controllerRef}
      onPointerUp={onControllerPointerUp}
      onPointerMove={onPointerMove}
      style={{ position: 'relative', width: '100%', height: '100%', cursor: dragging ? "grabbing" : "" }}
    >
      <PackagesProvider controllerFunctions={controllerFunctions} controllerStates={controllerStates}>
        {children}
        <div className="packageLayer" style={{ position: 'absolute', width: '100%', height: '100%', top: "0", left: "0", pointerEvents: "none"}}>
          {dragging && (
            <div ref={draggingElementRef} style={{ position: 'absolute', left: draggingPos.current.x, top: draggingPos.current.y, transform: "translate(-50%, -50%)"}}>
              <Package
                styleSize="0.3rem"
                view={0.1}
                packageData={packages.get(dragging.id)}
                actions={[]}
                dragging={dragging}
              />
            </div>
          )}
        </div>

        <div className={`inspectionLayerContainer ${inspectedPackageId ? "visible" : ""}`}>
          { inspectedPackageId && (
            <div className="inspectionLayer">
              <span className="topInfo">Hold scroll<br/>& drag to rotate</span>
              <div className="cornerCloseButton"><Button icon="close" tooltip="Close" onClick={() => setInspectedPackageId(null)}/></div>
              <MiddleMouseController value={inspectedPackageView} setValue={setInspectedPackageView}/>
              <div style={{display: "flex", justifyContent: "center", alignItems: "center", height: "100%"}}>
                <Package
                    styleSize="1rem"
                    view={inspectedPackageView}
                    packageData={packages.get(inspectedPackageId)}
                    actions={["exposeLabelData", "allowWeighing"]}
                  />
              </div>
            </div>
          )}
        </div>
      </PackagesProvider>
    </div>
  );
}

export default PackageController;
