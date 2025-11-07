import { useMemo, useCallback, useRef, useState, createContext, useContext } from "react";

const InteractionsProviderContext = createContext();
export const useInteractionsProviderContext = () => useContext(InteractionsProviderContext);

const CursorFreeContext = createContext();
export const useCursorFreeContext = () => useContext(CursorFreeContext);

const HoverTargetContext = createContext();
export const useHoverTargetContext = () => useContext(HoverTargetContext);

const InteractionsProvider = ({ children }) => {

  const cursorFree = useRef(true);
  const setCursorFree = useCallback((free) => {
    cursorFree.current = free;
  }, []);


  // EWENTUALNIE ZMIENIĆ TO NA REF ZAMIAST STATE
  // bo przy hover teraz będą rerenderować się wszystkie itemy korzystające z targetu
  const [hoverTarget, setHoverTarget] = useState(null);
  const setHover = useCallback(({type, id, data}) => {
    setHoverTarget({ type, id, data });
  }, []);
  const unsetHover = useCallback((id) => {
    setHoverTarget((prev) => {
        if (!prev) return null;
        if (id === undefined || prev.id === id) {
        return null;
        }
        return prev;
    });
  }, []);


  const ctxVal = useMemo(
    () => ({
      setCursorFree,
      setHover,
      unsetHover,
    }),
    [setCursorFree, setHover, unsetHover]
  );

  return (
    <InteractionsProviderContext.Provider value={ctxVal}>
      <CursorFreeContext.Provider value={cursorFree}>
        <HoverTargetContext.Provider value={hoverTarget}>
          {children}
        </HoverTargetContext.Provider>
      </CursorFreeContext.Provider>
    </InteractionsProviderContext.Provider>
  );
};

export default InteractionsProvider;
