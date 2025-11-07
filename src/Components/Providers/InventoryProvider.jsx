import { useMemo, useCallback, useRef, useState, createContext, useContext } from "react";

const InventoryProviderContext = createContext();
export const useInventoryProviderContext = () => useContext(InventoryProviderContext);

const SlotAssignmentsContext = createContext();
export const useSlotAssignmentsContext = () => useContext(SlotAssignmentsContext);

const SelectedItemContext = createContext();
export const useSelectedItemContext = () => useContext(SelectedItemContext);

const ItemsContext = createContext();
export const useItemsContext = () => useContext(ItemsContext);

const InspectedItemContext = createContext();
export const useInspectedItemContext = () => useContext(InspectedItemContext);


const InventoryProvider = ({ controllerFunctions, controllerStates, children }) => {

  const ctxVal = useMemo(
    () => ({
      registerSlot: controllerFunctions.registerSlot,
      selectItem: controllerFunctions.selectItem,
      deselectItem: controllerFunctions.deselectItem,
      createItem: controllerFunctions.createItem,
      deleteItem: controllerFunctions.deleteItem,
      setSlotAssignments: controllerFunctions.setSlotAssignments,
      setItems: controllerFunctions.setItems,
      setSelectedItem: controllerFunctions.setSelectedItem,
      setInspectedItemId: controllerFunctions.setInspectedItemId,
      getSlot: controllerFunctions.getSlot
    }),
    [controllerFunctions]
  );

  return (
    <InventoryProviderContext.Provider value={ctxVal}>
      <SlotAssignmentsContext.Provider value={controllerStates.slotAssignments}>
        <SelectedItemContext.Provider value={controllerStates.selectedItem}>
          <ItemsContext.Provider value={controllerStates.items}>
            <InspectedItemContext.Provider value={controllerStates.inspectedItemId}>
              {children}
            </InspectedItemContext.Provider>
          </ItemsContext.Provider>
        </SelectedItemContext.Provider>
      </SlotAssignmentsContext.Provider>
    </InventoryProviderContext.Provider>
  );
};

export default InventoryProvider;
