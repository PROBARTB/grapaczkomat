import React from "react";
import "./DebugInfo.css";

const DebugInfoLocker = ({ locker, isOpen }) => {
  if(!locker) return (<div className="debugInfo"><span>NULL</span></div>);

  const displayMap = {
    "full": "📦",
    "bomb": "💣",
    "empty": "🚫"
  }
  return (
    <div className="debugInfo" style={isOpen ? {outline: "3px solid green"} : {}}>
      <span>
        <span className="valspan">#{locker.number}</span>
        <span className="valspan">{locker.size}</span>
        <span className="valspan">{locker.coords.col}:{locker.coords.row}</span>
        <span className="valspan">{displayMap[locker.type]}</span>
      </span>
      <span>🔓: {locker.openCodes?.map((code, i) => (
        <span key={i} className="valspan">{code}</span>
      ))}</span>
      <span>📦: {locker?.packageID}</span>
      <span>🧩: {locker.puzzleIDs?.map((id, i) => (
        <span key={i} className="valspan">{id}</span>
      ))}</span>
    </div>
  );
};

export default DebugInfoLocker;


// {
//       "number": "A1",
//       "openCodes": ["1234", "ABCD"],
//       "type": "full",
//       "coords": { "col": 0, "row": 0 },
//       "size": "M",
//       "packageID": "P1",
//       "puzzleIDs": ["Z1"]
//     }