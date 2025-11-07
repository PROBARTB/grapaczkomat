import React, { useState, createContext, useContext } from "react";
import "./DebugInfo.css";
import { useCursorFreeContext } from "../Providers/InteractionsProvider";

const DebugContext = createContext();
export const useDebugContext = () => useContext(DebugContext);

const Debug = ({ children }) => {
  // debug states
  const [showDebug, setShowDebug] = useState(false);
  const [debugLockers, setDebugLockers] = useState(false);
  const [debugPackages, setDebugPackages] = useState(false);
  const [debugPuzzles, setDebugPuzzles] = useState(false);
  const [debugZoomContainerTest, setDebugZoomContainerTest] = useState(false);
  const [debugPaczkomatControl, setdebugPaczkomatControl] = useState(false);
  const [debugPackageTest, setDebugPackageTest] = useState(false);

  const [errors, setErrors] = useState([]);
  const addError = (err, source="unknown") => {
    setErrors((prev) => [...prev, {err, source}]);
  }

//   const cursorFree = useCursorFreeContext();
//   console.log(cursorFree.current);

  return (
        <DebugContext.Provider value={{ setShowDebug, debugLockers, debugPackages, debugPuzzles, debugPaczkomatControl, debugZoomContainerTest, debugPackageTest, addError }}>
            {/* <button onClick={() => setShowDebug((prev) => !prev)} style={{top: "0", left: "0", position: "fixed", zIndex: "1000"}}></button> */}
            {showDebug && (
                <>
                <div className="debugMenu debugMenu-1" style={{top: "4rem", left: "0px"}}>
                    <label> <input type="checkbox"
                        checked={debugLockers}
                        onChange={() => setDebugLockers((prev) => !prev)}
                    /> Lockers debug info </label>
                    <label> <input type="checkbox"
                        checked={debugPackages}
                        onChange={() => setDebugPackages((prev) => !prev)}
                    /> Packages debug info</label>
                    <label> <input type="checkbox"
                        checked={debugPuzzles}
                        onChange={() => setDebugPuzzles((prev) => !prev)}
                    /> Puzzles debug info </label>
                    <label> <input type="checkbox"
                        checked={debugPaczkomatControl}
                        onChange={() => setdebugPaczkomatControl((prev) => !prev)}
                    /> debugPaczkomatControl </label>
                    <label> <input type="checkbox"
                        checked={debugPackageTest}
                        onChange={() => setDebugPackageTest((prev) => !prev)}
                    /> debugPackageTest </label>
                    <label> <input type="checkbox"
                        checked={debugZoomContainerTest}
                        onChange={() => setDebugZoomContainerTest((prev) => !prev)}
                    /> debugZoomContainerTest </label>
                </div>
                <div className="debugMenu debugMenu-2" style={{top: "8rem", right: "0px"}}>
                    {errors.map((err, i) => (
                        <span key={i}>{err.source}:{err.err}</span>
                    ))}
                </div>
                {/* <div className="debugMenu debugMenu-2" style={{top: "4rem", right: "0px"}}>
                    cursorFree:{cursorFree.current ? "true" : "false"}
                </div> */}
                </>
            )}

            {children}
        </DebugContext.Provider>
  );
};

export default Debug;