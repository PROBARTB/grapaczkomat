import React, { useMemo, useState, useCallback, useRef, createContext, useContext, useEffect } from 'react';
import { isPointInsideRect, randomPos } from '../../../utils';
import "../../Packages/PackageController/PackageController.css";

import InventoryItem from '../InventoryItem/InventoryItem';
import Button from '../../UI/Button/Button';
import { useCursorFreeContext, useHoverTargetContext, useInteractionsProviderContext } from '../../Providers/InteractionsProvider';
import InventoryProvider from '../../Providers/InventoryProvider';

// TRZEBA STWORZYC EventsController gdzie będzie ref/state do ostatniego zdarzenia.
// Po kliknięciu np. locker, package ustawia swoje dane w ref przez kontekst,
// a item useEffectem reaguje na zmianę (nowy event).
// https://copilot.microsoft.com/shares/bP6Y18KWfgAvfCvMnA5mg
// POWYŻSZY KOMENTARZ TO FARMAZON
// Lepiej: locker, package ustawiają się jako InteractionHoverTarget

const InventoryController = ({ children }) => {
  const cursorFree = useCursorFreeContext();
  const { setCursorFree, setHover, unsetHover } = useInteractionsProviderContext();
  const hoverTarget = useHoverTargetContext();


  const [slotAssignments, setSlotAssignments] = useState({});

  const getSlotEntry = (obj, itemId) => Object.entries(obj).find(([k, v]) => 
         v.type === "slot" ? v.itemId === itemId
         : v.type === "zone" ? v.items.some(i => i.itemId === itemId)
         : false
      );

  const getSlot = (slotId) => slotAssignments[slotId];

  const registerSlot = useCallback((slotId, type, slotSize, initialItemOrItems, itemStyleSize, perspectiveView, isHoveredFn, _el) => {
    setSlotAssignments(prev => {
      if (prev[slotId]) { return prev; }

      if (type === "slot" && !Array.isArray(initialItemOrItems))
        return { ...prev, [slotId]: { type, slotSize, itemStyleSize, perspectiveView, itemId: initialItemOrItems, isHovered: isHoveredFn, _el } };
      else if (type === "zone" && (Array.isArray(initialItemOrItems) || initialItemOrItems === null)) {
        return { ...prev, [slotId]: { type, slotSize, itemStyleSize, perspectiveView, items: initialItemOrItems, isHovered: isHoveredFn, _el } };
      }
      else { console.error("Unsupported slot type or bad initialItemOrItems argument") }
    });
    console.log(initialItemOrItems);
    Array.isArray(initialItemOrItems) ?
      initialItemOrItems.forEach((item, i) => createItem(item.itemId, item.type, item?.props || {}, slotId))
      : createItem(initialItemOrItems.itemId, initialItemOrItems.type, initialItemOrItems?.props || {}, slotId);
  }, [setSlotAssignments]);

  
  const [items, setItems] = useState({});

  const createItem = useCallback((id, type, props, slotId) => {
    setItems(prev => {
      if (prev[id]) return prev; 

      return { ...prev, [id]: { type, props } };
    });
    setSlotAssignments(prev => {
      const next = { ...prev };
      const slot = prev[slotId];
      if (!slot) console.error(`createItem: Slot ${slotId} does not exist`, prev);

      if (slot.items?.some(it => it.itemId === id)) return prev;

      const rect = slot?._el?.current.getBoundingClientRect();
      const itemPos = randomPos(100, 100, 100, 100, rect);

      slot.type === "slot" ?  next[slotId].itemId = id
      : slot.type === "zone" ? next[slotId].items = [ ...next[slotId].items, { itemId: id, x: itemPos.left, y: itemPos.top }]
      : console.error("Unsupported slot type");

      return next;
    });
  }, [setItems, setSlotAssignments]);

  const deleteItem = useCallback((id) => {
    setItems(prev => {
      if (!prev[id]) { console.error(`deleteItem: Item ${id} does not exist`); return prev; }

      const next = { ...prev };
      delete next[id];

      return next;
    });
    setSlotAssignments(prev => {
      const next = { ...prev };
      const slot = getSlotEntry(next, id);
      if (!slot) console.error(`deleteItem: no Slot with Item ${id}`);

      slot.type === "slot" ?  slot.itemId = null
      : slot.type === "zone" ? slot.items.filter((i) => i.itemId !== id)
      : console.error("Unsupported slot type");

      return next;
    });
  }, [setItems, setSlotAssignments]);


  const [selectedItem, setSelectedItem] = useState(null);
  const selectedItemRef = useRef(null);
  const selectedItemPos = useRef({x: 0, y:0});

  const actualItemRef = useRef(null);

  const controllerRef = useRef(null);

  const selectItem = useCallback((id, pointerX, pointerY, originRect) => {
    if (!cursorFree.current) return;
    const controllerRect = controllerRef.current.getBoundingClientRect();

    const [slotId, s] = getSlotEntry(slotAssignments, id);

    
    const slotRect = s._el.current.getBoundingClientRect();
    if(s.isHovered() && isPointInsideRect(pointerX, pointerY, slotRect))
      s.type === "zone" ? 
        setHover({ type: ["itemZone"], id: slotId, data: { slotSize: s.slotSize, itemStyleSize: s.itemStyleSize, itemPerspectiveView: s.perspectiveView, _el: s._el}})
      : setHover({ type: ["itemSlot"], id: slotId, data: { slotSize: s.slotSize, itemStyleSize: s.itemStyleSize, itemPerspectiveView: s.perspectiveView, _el: s._el}});
      
    
    setCursorFree(false);
    setSelectedItem({
      id,
      originRect,
      offsetX: pointerX - originRect.left,
      offsetY: pointerY - originRect.top,
    });
    selectedItemPos.current = {
      x: pointerX - controllerRect.left,
      y: pointerY - controllerRect.top
    }
    setSlotAssignments(prev => {
      const next = { ...prev };
      const prevSlotEntry = getSlotEntry(prev, id);
      if (!prevSlotEntry) return prev;
      const [prevSlotId, prevS] = prevSlotEntry;

      // remove item from previous
      if (prevS.type === "slot")
        next[prevSlotId].itemId = null;
      else if (prevS.type === "zone")
        next[prevSlotId].items = next[prevSlotId].items.filter(i => i.itemId !== id);

      return next;
    });
  }, [slotAssignments, setSlotAssignments, setSelectedItem, cursorFree, setCursorFree]);

  const onPointerMove = useCallback(e => {
    if (!selectedItem || !selectedItemRef.current) return;

    const controllerRect = controllerRef.current.getBoundingClientRect();
    //setSelectedItem(prev => ({ ...prev, posX: e.clientX - controllerRect.left, posY: e.clientY - controllerRect.top}));
    selectedItemPos.current = {
      x: e.clientX - controllerRect.left,
      y: e.clientY - controllerRect.top
    }

    selectedItemRef.current.style.left = `${selectedItemPos.current.x}px`;
    selectedItemRef.current.style.top = `${selectedItemPos.current.y}px`;

  }, [selectedItem]);

  const deselectItem = useCallback((pointerX, pointerY) => {
    if (!selectedItem) return;
    const { id: selectedItemId } = selectedItem;

    if (!hoverTarget?.type.includes("itemSlot") && !hoverTarget?.type.includes("itemZone")) return;

    setCursorFree(true);
    setSlotAssignments(prev => {
      const next = { ...prev };

      if (hoverTarget.type.includes("itemSlot")) {
        const targetSlot = prev[hoverTarget.id];
        if (!targetSlot) console.error(`no slot of id ${hoverTarget.id} from hoverTarget found in slotAssignments`);

        const isEmpty = !targetSlot.itemId;
        if (!isEmpty) return prev;
        
        next[hoverTarget.id].itemId = selectedItemId ;
      }
      else if (hoverTarget.type.includes("itemZone")) {
        const zoneRect = hoverTarget.data._el.current.getBoundingClientRect();
        const x = pointerX - zoneRect.left;
        const y = pointerY - zoneRect.top;

        const targetZone = prev[hoverTarget.id];
        if (!targetZone) console.error(`no zone of id ${hoverTarget.id} from hoverTarget found in slotAssignments`);
        if (targetZone.items.some(i => i.itemId === selectedItemId)) return prev;

        next[hoverTarget.id].items = [...targetZone.items, { itemId: selectedItemId, x, y }];
      }

      return next;
    });

    setSelectedItem(null);
    //setHoverTarget(null);
  }, [selectedItem, setSelectedItem, hoverTarget, setHover, setCursorFree, setSlotAssignments]);

  const onClick = useCallback(e => {
    actualItemRef.current?.onUse();
    deselectItem(e.clientX, e.clientY);
  }, [deselectItem]);

  const [inspectedItemId, setInspectedItemId] = useState(null);  

  const controllerFunctions = {
    registerSlot,
    selectItem,
    deselectItem,
    createItem,
    deleteItem,
    setSlotAssignments,
    setItems,
    setSelectedItem,
    setInspectedItemId,
    getSlot
  };

  const controllerStates = {
    items,
    slotAssignments,
    selectedItem,
    inspectedItemId,
  };

  // useEffect(() => {
  //   createItem("TESTID0", "crowbar", [], "ZTMStrefaI");
  //   createItem("TESTID1", "barcodeReader", [], "ZTMStrefaI");
  //   createItem("TESTID2", "squareCodeReader", [], "ZTMStrefaI");
  //   createItem("TESTID3", "weightScale", [], "ZTMStrefaI");
  // }, [])


  // console.log(hoverTarget);
  return (
    <div
      ref={controllerRef}
      onClick={onClick}
      onPointerMove={onPointerMove}
      style={{ position: 'relative', width: '100%', height: '100%', cursor: selectedItem ? hoverTarget?.type.includes("itemTarget") ? "pointer" : "grabbing" : "" }}
    >
      <InventoryProvider controllerFunctions={controllerFunctions} controllerStates={controllerStates}>
        {children}
        <div className="selectedItemLayer" style={{ position: 'absolute', width: '100%', height: '100%', top: "0", left: "0", pointerEvents: "none", zIndex: 5}}>
          {selectedItem && (
            <div ref={selectedItemRef} style={{ position: 'absolute', left: selectedItemPos.current.x, top: selectedItemPos.current.y, transform: "translate(-50%, -50%)"}}>
              <InventoryItem
                styleSize="0.3rem"
                view={0.1}
                id={selectedItem.id}
                type={items[selectedItem.id].type}
                props={items[selectedItem.id].props}
                actualItemRef={actualItemRef}
              />
            </div>
          )}
          <div style={{position: "fixed", zIndex: "9999", top: "100px", left: "30px"}}>{hoverTarget?.type[0]}{hoverTarget?.data.zoneId}{hoverTarget?.data.slotId}</div>
        </div>


        <div className={`inspectionLayerContainer ${inspectedItemId ? "visible" : ""}`}>
          { inspectedItemId && (
            <div className="inspectionLayer">
              <div className="cornerCloseButton"><Button icon="close" tooltip="Close" onClick={() => setInspectedItemId(null)}/></div>
              <div style={{display: "flex", justifyContent: "center", alignItems: "center", height: "100%"}}>
                <InventoryItem
                    styleSize="0.9rem"
                    view="0"
                    id={inspectedItemId}
                    type={items[inspectedItemId].type}
                    props={items[inspectedItemId].props}
                    actualItemRef={actualItemRef}
                  />
              </div>
            </div>
          )}
        </div>
      </InventoryProvider>
    </div>
  );
}

export default InventoryController;
