import { useEffect, useRef } from "react";

const MiddleMouseController = ({ value, setValue }) => {
  const isDragging = useRef(false);
  const startY = useRef(0);
  const startValue = useRef(0);

  const handlePointerDown = (e) => {
    if (e.button === 1) { // środkowy przycisk
      isDragging.current = true;
      startY.current = e.clientY;
      startValue.current = value; // zapamiętaj aktualną wartość
      e.preventDefault();
    }
  };

  const handlePointerMove = (e) => {
    if (isDragging.current) {
      const offsetY = e.clientY - startY.current;
      const sensitivity = 0.005;

      let newValue = startValue.current - offsetY * sensitivity;
      newValue = Math.min(1, Math.max(0, newValue));

      setValue(newValue);
    }
  };

  const handlePointerUp = () => {
    isDragging.current = false;
  };

  useEffect(() => {
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [value]);

  return null;
};

export default MiddleMouseController;
