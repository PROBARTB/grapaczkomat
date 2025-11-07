import React from "react";
import "./DragSelectInput.css";
import LiquidGlassElement from "../LiquidGlassElement/LiquidGlassElement";
import { formatString } from "../../../utils";

const DragSelectInput = ({ available, selected, onChange }) => {
  const handleDragStart = (e, item, from) => {
    e.dataTransfer.setData("item", item);
    e.dataTransfer.setData("from", from);
  };

  const handleDrop = (e, to) => {
    const item = e.dataTransfer.getData("item");
    const from = e.dataTransfer.getData("from");

    if (from === "available" && to === "selected") {
      onChange([...selected, item]);
    } else if (from === "selected" && to === "available") {
      onChange(selected.filter((i) => i !== item));
    }
  };

  const allowDrop = (e) => e.preventDefault();

  return (
    <div className="dragSelectInput">
      <div
        className="zoneAvailable"
        onDrop={(e) => handleDrop(e, "available")}
        onDragOver={allowDrop}
      >
        <LiquidGlassElement color="rgba(0, 0, 0, 0.25)">
          <div className="zoneContent">
            <div className="labels">
            {available
                .filter((i) => !selected.includes(i))
                .map((item) => (
                <div
                    key={item}
                    className="label"
                    draggable
                    onDragStart={(e) => handleDragStart(e, item, "available")}
                >
                    <LiquidGlassElement color="rgba(0, 0, 0, 0.25)">
                        <span>{formatString(item)}</span>
                    </LiquidGlassElement>
                </div>
                ))}
                { available.filter((i) => !selected.includes(i)).length === 0 && (
                    <span>Drag here to remove items</span>
                )}
            </div>
          </div>
        </LiquidGlassElement>
      </div>
      <div className="middleZoneBar">
        &gt;
      </div>
      <div
        className="zoneSelected"
        onDrop={(e) => handleDrop(e, "selected")}
        onDragOver={allowDrop}
      >
        <LiquidGlassElement color="rgba(0, 0, 0, 0.25)">
          <div className="zoneContent">
            <div className="labels">
                {selected.map((item) => (
                <div
                    key={item}
                    className="label"
                    draggable
                    onDragStart={(e) => handleDragStart(e, item, "selected")}
                >
                    <LiquidGlassElement color="rgba(0, 0, 0, 0.25)">
                        <span>{formatString(item)}</span>
                    </LiquidGlassElement>
                </div>
                ))}
                { selected.length === 0 && (
                    <span>Drag here to add items</span>
                )}
            </div>
          </div>
        </LiquidGlassElement>
      </div>
    </div>    
  );
};

export default DragSelectInput;
