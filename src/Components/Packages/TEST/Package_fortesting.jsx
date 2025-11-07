import React, { useRef, useState, useMemo } from "react";
import "../Package/Package.css";
import { canFit, usePackageContext } from "../PackageController/PackageController";
import PackageLabel from "../Package/PackageLabel";
import { randomInRange } from "../../../utils";

const Package_fortesting = ({ packageData, view = 0.9, styleSize = "1rem" }) => {
  if (!packageData) return null;

  const {
    id,
    size, // A, B, C
    shape,
    weight, 
    material,  
    tapeColor,
    fragile, // true/false
    thisSideUp, // true/false
    courierRegion,
    destination,
    COD, // 1000.00
    PWW, // false
    sender,
    recipient,
    recipientAddressLine1,
    recipientAddressLine2,
    phoneNumber,
    number,
    suffix,
    barcode,
    squareCode,
    remarks,
    refNumber,
    loot,
  } = packageData;

  const { openedPackages, setOpened, beginDrag, dragging, hoverTarget } = usePackageContext();

  const pkgRef = useRef(null);

  const isDragging = dragging?.id === id;
  const translateX = dragging?.translateX;
  const translateY = dragging?.translateY;
  const offsetX = dragging?.offsetX || 0;
  const offsetY = dragging?.offsetY || 0;
  // console.log(translateX - offsetX, translateY - offsetY);

      //TEMP TEST
  const [v, setv] = useState(0);


  const scale = isDragging ? (hoverTarget && canFit(size, hoverTarget.slotSize) ? 1.0 : 1.0) : 1.0;
  const currentStyleSize = isDragging && hoverTarget && canFit(size, hoverTarget.slotSize) ? hoverTarget.packageStyleSize : `${v + 1}rem` ;
  const currentView = isDragging && hoverTarget && canFit(size, hoverTarget.slotSize) ? hoverTarget.perspectiveView : 0.9;

  const onPointerDown = e => {
    if (e.button !== 0) return; // LMB only
    const rect = pkgRef.current.getBoundingClientRect();
    beginDrag(id, e.clientX, e.clientY, rect);
    e.stopPropagation();
    // console.log("Begin dragging:", id, dragging);
  };

  const onOpenClick = e => {
    setOpened(id, !openedPackages[id]);
    e.stopPropagation();
  };

  const SIZE_MAP = {L: "C", M: "B", S: "A", XS: "XS"}
  const convertSize = (size) => {
    return SIZE_MAP[size];
  }

  const SIZE_DIMENTIONS_MAP = {
    "box_S": {width : "15", height: "10", depth: "20"},
    "box_M": {width : "25", height: "20", depth: "30"},
    "box_L": {width : "35", height: "35", depth: "35"},
    "wrapped_S": {width : "15", height: "5", depth: "20"},
    "wrapped_M": {width : "25", height: "10", depth: "30"},
    "wrapped_L": {width : "35", height: "15", depth: "35"},
    "envelope_S": {width : "15", height: "2", depth: "20"},
    "envelope_M": {width : "25", height: "2", depth: "30"},
    "envelope_L": {width : "35", height: "2", depth: "40"},
  };
  //console.log(`${shape}_${size}`);
  const { width, height, depth } = SIZE_DIMENTIONS_MAP[`${shape}_${size}`] || { width: "10", height: "10", depth: "10" };

  //const v = Math.max(0, Math.min(1, view));
  const packageSceneStyle = {
    "--_width": `${width}`,
    "--_height": `${height}`,
    "--_depth": `${depth}`,
    "--view": currentView
  };

  const packageSceneClassName = [
    "pkgScene",
    `shape-${shape}`,
    `mat-${material}`,
    `tape-${tapeColor}`
  ].join(" ");

  // const randomPos = (offleft, offtop, offright, offbottom, rect) => {
  //   const left = randomInRange(offleft, rect.left - offright);
  //   const top = randomInRange(offtop, rect.top - offbottom);
  
  //   return {
  //     left: top,
  //     top:  left
  //   };
  // }
  return (
    <div
      className="package"
      style={{
        "--_size": currentStyleSize,
        "--_scale": scale,
        "--_offsetX": `${translateX }px`,
        "--_offsetY": `${translateY }px`,
        "--_transformTransition": dragging ? " " : ", transform 0.2s",
        pointerEvents: dragging ? "none" : "all",

      }}
    >
      <input style={{userSelect: "none"}} type="range" min="0" max="1" step="0.01" value={v} onChange={(e) => setv(e.target.value)}/>{v}
    <div 
      className="packageBody"
      ref={pkgRef}
      onPointerDown={onPointerDown}
      style={{cursor: "pointer"}}
    >
        { shape === "box" && (
            <div className={`${packageSceneClassName} zoomTarget`} style={packageSceneStyle}>
                <div className="pkgTop">
                    <div className="mat">
                        <div className="tape" />
                        <span style={{transition: 0, position: "absolute", left: `10%`, top: `10%`}}><PackageLabel packageData={packageData}/></span>
                        <div>
                          box
                        </div>
                    </div>
                </div>
                <div className="pkgFront">
                    <div className="mat">
                        <div className="tape" />
                    </div>
                </div>
            </div>
        )}
        { shape === "wrapped" && (
            <div className={packageSceneClassName} style={packageSceneStyle}>
                <div className="pkgTop">
                    <div className="mat">
                        <div className="tape" />
                        <span style={{position: "absolute", left: `10%`, top: `10%`}}><PackageLabel packageData={packageData}/></span>
                        <div>
                          wrapped
                        </div>
                    </div>
                </div>
                <div className="pkgFront">
                    <div className="mat">
                        <div className="tape" />
                    </div>
                </div>
            </div>
        )}
        { shape === "envelope" && (
            <div className={packageSceneClassName} style={packageSceneStyle}>
                <div className="pkgTop">
                    <div className="mat">
                        <div className="tape" />
                        <span style={{position: "absolute", left: `10%`, top: `10%`}}><PackageLabel packageData={packageData}/></span>
                        <div>
                          envelope
                        </div>
                    </div>
                </div>
                <div className="pkgFront">
                    <div className="mat">
                        <div className="tape" />
                    </div>
                </div>
            </div>
        )}
        { !["box", "wrapped", "envelope"].includes(shape) && (<div>SHAPE "{shape}" NOT SUPPORTED</div>)}
    </div>
      {/* <button onClick={onOpenClick}>
            {openedById[id] ? 'Close' : 'Open'}
      </button> */}
    </div>
  );
};

export default Package_fortesting;
