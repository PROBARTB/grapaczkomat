import { useMemo, useCallback, useRef, useState, createContext, useContext } from "react";

const PackagesProviderContext = createContext();
export const usePackagesProviderContext = () => useContext(PackagesProviderContext);

const SlotAssignmentsContext = createContext();
export const useSlotAssignmentsContext = () => useContext(SlotAssignmentsContext);

const PackageDraggingContext = createContext();
export const usePackageDraggingContext = () => useContext(PackageDraggingContext);

const PackagesContext = createContext();
export const usePackagesContext = () => useContext(PackagesContext);

const OpenedPackagesContext = createContext();
export const useOpenedPackagesContext = () => useContext(OpenedPackagesContext);

const InspectedPackageContext = createContext();
export const useInspectedPackageContext = () => useContext(InspectedPackageContext);

const PackagesProvider = ({ controllerFunctions, controllerStates, children }) => {

  const ctxVal = useMemo(
    () => ({
      registerSlot: controllerFunctions.registerSlot,
      beginDrag: controllerFunctions.beginDrag,
      endDrag: controllerFunctions.endDrag,
      openPackage: controllerFunctions.openPackage,
      setSlotAssignments: controllerFunctions.setSlotAssignments,
      setInspectedPackageId: controllerFunctions.setInspectedPackageId,
      getSlot: controllerFunctions.getSlot,
      draggingRef: controllerStates.draggingRef
    }),
    [controllerFunctions]
  );

  return (
    <PackagesProviderContext.Provider value={ctxVal}>
      <SlotAssignmentsContext.Provider value={controllerStates.slotAssignments}>
        <PackageDraggingContext.Provider value={controllerStates.dragging}>
          <PackagesContext.Provider value={controllerStates.packages}>
            <OpenedPackagesContext.Provider value={controllerStates.openedPackages}>
              <InspectedPackageContext.Provider value={controllerStates.inspectedPackageId}>
                {children}
              </InspectedPackageContext.Provider>
            </OpenedPackagesContext.Provider>
          </PackagesContext.Provider>
        </PackageDraggingContext.Provider>
      </SlotAssignmentsContext.Provider>
    </PackagesProviderContext.Provider>
  );
};

export default PackagesProvider;
