import React from "react";
import "./DebugInfo.css";

const DebugInfoPuzzle = ({ puzzles }) => {
  if(!puzzles) return (<div className="debugInfo"><span>NULL</span></div>);

  const displayMap = {
    "hard": "🔴",
    "easy": "🟢",
  }
  return (
    <div className="debugInfo">
      <div className="wrapperHorizontal">
        {puzzles.map((puzzle, i) => (
          <div className="wrapperVertical" key={i}>
            <span>
              <span className="valspan">#{puzzle.id}</span>
              <span className="valspan">{displayMap[puzzle.difficulty]}</span>
            </span>
            <span>{puzzle.prompt}</span>
            <span>{puzzle.hint}</span>
            <span>
              <span className="valspan">{puzzle.solution}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DebugInfoPuzzle;


// {
//       "id": "1",
//       "difficulty": "easy",
//       "prompt": "Która skrytka ma paczkę z czerwonym paskiem?",
//       "hint": "Sprawdź kolumnę A",
//       "solution": "A1"
//     }