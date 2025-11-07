import { useState, useRef, useEffect, useCallback } from "react";

export const wait = async(ms) => new Promise(resolve => setTimeout(resolve, ms));

export const randomInRange = (min, max) =>  Math.random() * (max - min) + min;

export const isPointInsideRect = (x, y, rect) => {
  // console.log(x, y, rect, x >= Math.floor(rect.left),
  //     x <= Math.ceil(rect.right),
  //     y >= Math.floor(rect.top),
  //     y <= Math.ceil(rect.bottom))
    return (
      x >= Math.floor(rect.left) &&
      x <= Math.ceil(rect.right) &&
      y >= Math.floor(rect.top) &&
      y <= Math.ceil(rect.bottom)
    )
}

export const randomPos = (offleft, offtop, offright, offbottom, rect) => {
  const left = randomInRange(offleft, rect.width - offright);
  const top = randomInRange(offtop, rect.height - offbottom);

    // console.log(offleft, offtop, offright, offbottom, rect, top, left);

  return {
    left: left,
    top:  top
  };
}

export const usePrevious = (value) => {
  const [prev, setPrev] = useState();
  const [c, setC] = useState();
  useEffect(() => {
    setPrev(c);
    setC(value);
  }, [value]);

  return prev;
};

export function formatString(str) {
  return str
    .replace(/([A-Z])/g, ' $1')
    .trim()
    .replace(/\b\w/g, char => char.toUpperCase());
}



// export function useTimer() {
//   const [time, setTime] = useState(0);
//   const [running, setRunning] = useState(false);
//   const startRef = useRef(null);
//   const intervalRef = useRef(null);

//   const start = useCallback(() => {
//     if (intervalRef.current !== null) return;
//     setRunning(true);
//     if(startRef.current === null) startRef.current = Date.now();
//     intervalRef.current = setInterval(() => {
//       const diff = (Date.now() - startRef.current) / 1000;
//       setTime(diff);
//     }, 10); // refresh every 10ms
//   }, [time]);

//   const stop = useCallback(() => {
//     if (intervalRef.current !== null) {
//       clearInterval(intervalRef.current);
//       intervalRef.current = null;
//       setRunning(false);
//     }
//   }, []);

//   const reset = useCallback(() => {
//     stop();
//     setTime(0);
//     startRef.current = null;
//   }, [stop]);


//   useEffect(() => {
//     return () => clearInterval(intervalRef.current);
//   }, []);

//   return { time, setTime, running, start, stop, reset };
// }

export function useTimer(direction = "up", limitTime = 0, onEnd) {
  const [time, setTime] = useState(direction === "down" ? limitTime : 0);
  const [running, setRunning] = useState(false);

  const startRef = useRef(null);
  const offsetRef = useRef(0); // przesunięcie po pauzie / addTime
  const intervalRef = useRef(null);

  const computeTime = useCallback(() => {
    if (startRef.current === null) return;
    const diff = (Date.now() - startRef.current) / 1000 + offsetRef.current;

    if (direction === "up") {
      const newTime = diff;
      setTime(newTime);
      if (limitTime > 0 && newTime >= limitTime) {
        stop();
        if (onEnd) onEnd();
      }
    } else {
      const newTime = Math.max(0, limitTime - diff);
      setTime(newTime);
      if (newTime <= 0) {
        stop();
        if (onEnd) onEnd();
      }
    }
  }, [direction, limitTime, onEnd]);

  const start = useCallback(() => {
    if (intervalRef.current !== null) return;
    setRunning(true);
    startRef.current = Date.now();
    intervalRef.current = setInterval(computeTime, 50); // odświeżanie co 50ms
  }, [computeTime]);

  const stop = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setRunning(false);
  }, []);

  const reset = useCallback(
    (newLimit = limitTime) => {
      stop();
      offsetRef.current = 0;
      startRef.current = null;
      setTime(direction === "down" ? newLimit : 0);
    },
    [stop, direction, limitTime]
  );

  const pause = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (startRef.current !== null) {
      const diff = (Date.now() - startRef.current) / 1000;
      offsetRef.current += diff;
    }
    setRunning(false);
  }, []);

  const resume = useCallback(() => {
    if (intervalRef.current === null) {
      startRef.current = Date.now();
      intervalRef.current = setInterval(computeTime, 50);
      setRunning(true);
    }
  }, [computeTime]);

  const addTime = useCallback((delta) => {
    if (direction === "up") {
      offsetRef.current -= delta; // przesuwamy "cel"
    } else {
      offsetRef.current -= delta; // dla down też działa jako przesunięcie
    }
    computeTime();
  }, [computeTime, direction]);

  useEffect(() => {
    return () => clearInterval(intervalRef.current);
  }, []);

  return { time, running, limitTime, start, stop, reset, pause, resume, addTime, setTime };
}
