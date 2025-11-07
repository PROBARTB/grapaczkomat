import React, { useRef, useState, useMemo, useEffect } from "react";
import { canFit } from "../PackageController/PackageController";
import "./Package.css";

import PackageLabel from "./PackageLabel";
import Button from "../../UI/Button/Button";
import ContextMenu from "../../UI/ContextMenu/ContextMenu";
import CautionLabels from "./CautionLabels";
import { useCursorFreeContext, useHoverTargetContext, useInteractionsProviderContext } from "../../Providers/InteractionsProvider";
import { useFlaggedPackageContext, useGameContext } from "../../Providers/GameProvider";
import { useOpenedPackagesContext, usePackageDraggingContext, usePackagesProviderContext } from "../../Providers/PackagesProvider";


const Package = ({ packageData, view = 0.9, styleSize = "1rem", dragging = null, actions = [] }) => {
  if (!packageData) return null;

  // available actions: contextMenu, beginDrag, exposeLabelData, allowWeighing
  // const exposeLabelData = actions.includes("exposeLabelData");

  // const {
  //   id,
  //   size, // A, B, C
  //   shape,
  //   weight, 
  //   material,  
  //   tapeColor,
  //   fragile, // true/false
  //   thisSideUp, // true/false
  //   courierRegion,
  //   destination,
  //   COD, // 1000.00
  //   PWW, // false
  //   sender,
  //   recipient,
  //   recipientAddressLine1,
  //   recipientAddressLine2,
  //   phoneNumber,
  //   number,
  //   suffix,
  //   barcode,
  //   squareCode,
  //   remarks,
  //   refNumber,
  //   loot,
  // } = packageData;

  // const { setHover, unsetHover } = useInteractionsProviderContext();
  // const { openPackage, beginDrag, setInspectedPackageId } = usePackagesProviderContext();
  // const openedPackages = useOpenedPackagesContext();
  // const cursorFree = useCursorFreeContext();
  // const { setCursorFree } = useInteractionsProviderContext();
  // const { setFlaggedPackageId } = useGameContext();
  // const flaggedPackageId = useFlaggedPackageContext();

  // const pkgRef = useRef(null);

  // const isOpen = openedPackages[id] === true;
  // const isFlagged = flaggedPackageId === id;

  // const offsetX = dragging?.offsetX || 0;
  // const offsetY = dragging?.offsetY || 0;

  // const currentStyleSize = dragging && hoverTarget && canFit(size, hoverTarget.slotSize) ? hoverTarget.packageStyleSize : styleSize;
  // const currentView = dragging && hoverTarget && canFit(size, hoverTarget.slotSize) ? hoverTarget.perspectiveView : view;

  // let onPointerDown;
  // if (actions.includes("beginDrag")) {
  //   onPointerDown = e => {
  //     if (!cursorFree.current) return;
  //     if (e.button !== 0) return; // LMB

  //     const rect = pkgRef.current.getBoundingClientRect();
  //     beginDrag(id, e.clientX, e.clientY, rect);
  //     e.stopPropagation();
  //   };
  // }

  // const onOpenClick = (e) => {
  //   openPackage(id);
  //   e.stopPropagation();
  // };
  // const onFlagClick = (e) => {
  //   if (isFlagged) setFlaggedPackageId(null);
  //   else setFlaggedPackageId(id);
  //   e.stopPropagation();
  // };

  // const SIZE_DIMENTIONS_MAP = {
  //   "box_S": {width : "20", height: "5", depth: "30"},
  //   "box_M": {width : "25", height: "20", depth: "30"},
  //   "box_L": {width : "35", height: "35", depth: "35"},
  //   "wrapped_S": {width : "20", height: "5", depth: "30"},
  //   "wrapped_M": {width : "25", height: "10", depth: "30"},
  //   "wrapped_L": {width : "35", height: "15", depth: "35"},
  //   "envelope_S": {width : "15", height: "2", depth: "20"},
  //   "envelope_M": {width : "25", height: "2", depth: "30"},
  //   "envelope_L": {width : "35", height: "2", depth: "40"},
  // };
  // //console.log(`${shape}_${size}`);
  // const { width, height, depth } = SIZE_DIMENTIONS_MAP[`${shape}_${size}`] || { width: "10", height: "10", depth: "10" };


  // const packageSceneStyle = {
  //   "--_width": `${width}`,
  //   "--_height": `${height}`,
  //   "--_depth": `${depth}`,
  //   "--view": currentView,
  // };

  // const packageSceneClassName = [
  //   "pkgScene",
  //   `shape-${shape}`,
  //   `mat-${material}`,
  //   `tape-${tapeColor}`
  // ].join(" ");

  // const [contextMenu, setContextMenu] = useState(null);

  // let handleContextMenu;
  // if (actions.includes("contextMenu") && !isOpen) {
  //   handleContextMenu = (e) => {
  //     e.preventDefault();
  //     if (!cursorFree.current) return;
  //     setContextMenu({ x: e.clientX, y: e.clientY});
  //   }
  // }

  // const [packageScaled, setPackageScaled] = useState(false);
  // useEffect(() => {
  //   if (dragging) requestAnimationFrame(() => setPackageScaled(true));
  // }, []);


  // let handlePackageMouseEnter;
  // let handlePackageMouseLeave;
  // if (actions.includes("allowWeighing")) {
  //   handlePackageMouseEnter = () => {
  //     setHover({ type: ["package"], id: id, data: { weight: weight } });
  //   }
  //   handlePackageMouseLeave = () => {
  //     unsetHover(id);
  //   }
  // }



   return dragging ? (
  <PackageDragging
    packageData={packageData}
    view={view}
    styleSize={styleSize}
    actions={actions}
  />
) : (
  <PackageNormal
    packageData={packageData}
    view={view}
    styleSize={styleSize}
    actions={actions}
  />
  
)

//return (

    // <div
    //   className={`package ${packageScaled ? "packageScaled" : ""}`}
    //   style={{
    //     "--_size": currentStyleSize,
    //     "--_scale": 1.0,
    //     "--_offsetX": `${offsetX}px`,
    //     "--_offsetY": `${offsetY}px`,
    //     // "--_transformTransition": dragging ? " " : ", transform 0.2s",
    //     pointerEvents: dragging ? "none" : "all",
    //     position: "relative"
    //   }}
    //   onContextMenu={handleContextMenu}
    //   onMouseLeave={() => setContextMenu(null)}
    // >
    // <div 
    //   className="packageBody"
    //   ref={pkgRef}
    //   onPointerDown={onPointerDown}
    //   onMouseEnter={handlePackageMouseEnter}
    //   onMouseLeave={handlePackageMouseLeave}
    //   style={{cursor: "grab"}}
    // >
    //   { !isOpen && <PackageFull shape={shape} isFlagged={isFlagged} packageSceneClassName={packageSceneClassName} packageSceneStyle={packageSceneStyle} packageData={packageData} exposeLabelData={exposeLabelData}/>}
    //   { isOpen && <PackageOpened shape={shape} isFlagged={isFlagged} packageSceneClassName={packageSceneClassName} packageSceneStyle={packageSceneStyle} packageData={packageData} exposeLabelData={exposeLabelData}/>}
    // </div>
    //     <ContextMenu pos={contextMenu} on={contextMenu}>
    //             <Button name="inspect" icon="feature_search" tooltip="Inspect" onClick={() => setInspectedPackageId(id)}/>
    //             <Button name="flagAsWinning" icon="flag_check" tooltip="Flag As Winning" onClick={onFlagClick}/>
    //             <Button name="open" icon="content_cut" tooltip="Open Package" onClick={onOpenClick}/>
    //             {/* <Button name="close" icon="close" tooltip="Close This" onClick={() => setContextMenu(null)}/> */}
    //     </ContextMenu>

    // </div>
  //);

};

// PACKAGE DRAGGING
  const PackageDragging = ({packageData, view, styleSize, actions}) => {
    // available actions: contextMenu, beginDrag, exposeLabelData, allowWeighing
  const exposeLabelData = actions.includes("exposeLabelData");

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

  const hoverTarget = useHoverTargetContext();
  const openedPackages = useOpenedPackagesContext();
  const flaggedPackageId = useFlaggedPackageContext();
  const dragging = usePackageDraggingContext();

  const pkgRef = useRef(null);

  const isOpen = openedPackages[id] === true;
  const isFlagged = flaggedPackageId === id;

  const offsetX = dragging?.offsetX || 0;
  const offsetY = dragging?.offsetY || 0;

  const currentStyleSize = hoverTarget && canFit(size, hoverTarget.data.slotSize) ? hoverTarget.data.packageStyleSize : styleSize;
  const currentView = hoverTarget && canFit(size, hoverTarget.data.slotSize) ? hoverTarget.data.packagePerspectiveView : view;

  const SIZE_DIMENTIONS_MAP = {
    "box_S": {width : "20", height: "5", depth: "30"},
    "box_M": {width : "25", height: "20", depth: "30"},
    "box_L": {width : "35", height: "35", depth: "35"},
    "wrapped_S": {width : "20", height: "5", depth: "30"},
    "wrapped_M": {width : "25", height: "10", depth: "30"},
    "wrapped_L": {width : "35", height: "15", depth: "35"},
    "envelope_S": {width : "15", height: "2", depth: "20"},
    "envelope_M": {width : "25", height: "2", depth: "30"},
    "envelope_L": {width : "35", height: "2", depth: "40"},
  };
  //console.log(`${shape}_${size}`);
  const { width, height, depth } = SIZE_DIMENTIONS_MAP[`${shape}_${size}`] || { width: "10", height: "10", depth: "10" };


  const packageSceneStyle = {
    "--_width": `${width}`,
    "--_height": `${height}`,
    "--_depth": `${depth}`,
    "--view": currentView,
  };

  const packageSceneClassName = [
    "pkgScene",
    `shape-${shape}`,
    `mat-${material}`,
    `tape-${tapeColor}`
  ].join(" ");

  const [packageScaled, setPackageScaled] = useState(false);
  useEffect(() => {
    requestAnimationFrame(() => setPackageScaled(true));
  }, []);

  return (
    <div
      className={`package ${packageScaled ? "packageScaled" : ""}`}
      style={{
        "--_size": currentStyleSize,
        "--_scale": 1.0,
        "--_offsetX": `${offsetX}px`,
        "--_offsetY": `${offsetY}px`,
        pointerEvents: "none",
        position: "relative"
      }}
    >
      <div 
        className="packageBody"
        ref={pkgRef}
        style={{cursor: "grab"}}
      >
        { !isOpen && <PackageFull shape={shape} isFlagged={isFlagged} packageSceneClassName={packageSceneClassName} packageSceneStyle={packageSceneStyle} packageData={packageData} exposeLabelData={exposeLabelData}/>}
        { isOpen && <PackageOpened shape={shape} isFlagged={isFlagged} packageSceneClassName={packageSceneClassName} packageSceneStyle={packageSceneStyle} packageData={packageData} exposeLabelData={exposeLabelData}/>}
      </div>
    </div>
  );
  }

  // PACKAGE NORMAL === NOT DRAGGING
  const PackageNormal = ({packageData, view, styleSize, actions}) => {
    const exposeLabelData = actions.includes("exposeLabelData");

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
    destinationPoint,
    destinationCountry,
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

  const { setHover, unsetHover } = useInteractionsProviderContext();
  const { openPackage, beginDrag, setInspectedPackageId } = usePackagesProviderContext();
  const openedPackages = useOpenedPackagesContext();
  const cursorFree = useCursorFreeContext();
  const { setCursorFree } = useInteractionsProviderContext();
  const { setFlaggedPackageId } = useGameContext();
  const flaggedPackageId = useFlaggedPackageContext();

  const pkgRef = useRef(null);

  const isOpen = openedPackages[id] === true;
  const isFlagged = flaggedPackageId === id;

  const currentStyleSize = styleSize;
  const currentView = view;

  let onPointerDown;
  if (actions.includes("beginDrag")) {
    onPointerDown = e => {
      console.log(cursorFree.current);
      if (!cursorFree.current) return;
      if (e.button !== 0) return; // LMB

      const rect = pkgRef.current.getBoundingClientRect();
      beginDrag(id, e.clientX, e.clientY, rect);
      e.stopPropagation();
    };
  }

  const onOpenClick = (e) => {
    openPackage(id);
    e.stopPropagation();
  };
  const onFlagClick = (e) => {
    console.log(flaggedPackageId, isFlagged);

    if (isFlagged) {setFlaggedPackageId(null); console.log("FLAGGEDDDDD")}
    else setFlaggedPackageId(id);


    e.stopPropagation();
  };

  const SIZE_DIMENTIONS_MAP = {
    "box_S": {width : "20", height: "5", depth: "30"},
    "box_M": {width : "25", height: "20", depth: "30"},
    "box_L": {width : "35", height: "35", depth: "35"},
    "wrapped_S": {width : "20", height: "5", depth: "30"},
    "wrapped_M": {width : "25", height: "10", depth: "30"},
    "wrapped_L": {width : "35", height: "15", depth: "35"},
    "envelope_S": {width : "15", height: "2", depth: "20"},
    "envelope_M": {width : "25", height: "2", depth: "30"},
    "envelope_L": {width : "35", height: "2", depth: "40"},
  };
  //console.log(`${shape}_${size}`);
  const { width, height, depth } = SIZE_DIMENTIONS_MAP[`${shape}_${size}`] || { width: "10", height: "10", depth: "10" };


  const packageSceneStyle = {
    "--_width": `${width}`,
    "--_height": `${height}`,
    "--_depth": `${depth}`,
    "--view": currentView,
  };

  const packageSceneClassName = [
    "pkgScene",
    `shape-${shape}`,
    `mat-${material}`,
    `tape-${tapeColor}`
  ].join(" ");

  const [contextMenu, setContextMenu] = useState(null);

  let handleContextMenu;
  if (actions.includes("contextMenu") && !isOpen) {
    handleContextMenu = (e) => {
      e.preventDefault();
      if (!cursorFree.current) return;
      setContextMenu({ x: e.clientX, y: e.clientY});
    }
  }

  const [packageScaled, setPackageScaled] = useState(false);


  let handlePackageMouseEnter;
  let handlePackageMouseLeave;
  if (actions.includes("allowWeighing")) {
    handlePackageMouseEnter = () => {
      setHover({ type: ["package"], id: id, data: { weight: weight } });
    }
    handlePackageMouseLeave = () => {
      unsetHover(id);
    }
  }


  return (
    <div
      className={`package ${packageScaled ? "packageScaled" : ""}`}
      style={{
        "--_size": currentStyleSize,
        "--_scale": 1.0,
        "--_offsetX": `${0}px`,
        "--_offsetY": `${0}px`,
        // "--_transformTransition": dragging ? " " : ", transform 0.2s",
        pointerEvents: "all",
        position: "relative"
      }}
      onContextMenu={handleContextMenu}
      onMouseLeave={() => setContextMenu(null)}
    >
    <div 
      className="packageBody"
      ref={pkgRef}
      onPointerDown={onPointerDown}
      onMouseEnter={handlePackageMouseEnter}
      onMouseLeave={handlePackageMouseLeave}
      style={{cursor: "grab"}}
    >
      { !isOpen && <PackageFull shape={shape} isFlagged={isFlagged} packageSceneClassName={packageSceneClassName} packageSceneStyle={packageSceneStyle} packageData={packageData} exposeLabelData={exposeLabelData}/>}
      { isOpen && <PackageOpened shape={shape} isFlagged={isFlagged} packageSceneClassName={packageSceneClassName} packageSceneStyle={packageSceneStyle} packageData={packageData} exposeLabelData={exposeLabelData}/>}
    </div>
        <ContextMenu pos={contextMenu} on={contextMenu}>
                <Button name="inspect" icon="feature_search" tooltip="Inspect" onClick={() => setInspectedPackageId(id)}/>
                <Button name="flagAsWinning" icon="flag_check" tooltip="Flag As Winning" onClick={onFlagClick}/>
                <Button name="open" icon="content_cut" tooltip="Open Package" onClick={onOpenClick}/>
                {/* <Button name="close" icon="close" tooltip="Close This" onClick={() => setContextMenu(null)}/> */}
        </ContextMenu>

    </div>
  );
  }


  const PackageFull = ({shape, isFlagged, packageSceneClassName, packageSceneStyle, packageData, exposeLabelData}) => (
      <>
            { shape === "box" && (
            <div className={`${packageSceneClassName}`} style={packageSceneStyle}>
                <div className="pkgTop">
                    <div className="mat">
                        <div className="tape" style={{height: "100%", width: "calc(var(--_size) * 4)", left: "45%"}}/>
                        <div className="tapeRotated" style={{height: "var(--width)", width: "calc(var(--_size) * 4)", top: "calc(var(--_size) * 2)"}}/>
                        <div className="tapeRotated" style={{height: "var(--width)", width: "calc(var(--_size) * 4)", top: "calc(100% + (var(--_size) * 2))"}}/>
                        <span style={{ position: "absolute", left: `calc(var(--_size) * 1.5)`, top: `calc(var(--_size) * 1.5)` }}>
                          <PackageLabel packageData={packageData} exposeLabelData={exposeLabelData}/>
                        </span>
                        { isFlagged === true && (
                          <div style={{position: "absolute", top: "25%", right: "25%", transform: "rotate(25deg)", fontSize: "calc(var(--_size) * 6)"}}>
                            ✅
                          </div>
                        )}
                        <div>
                          box
                        </div>
                    </div>
                </div>
                <div className="pkgFront">
                    <div className="mat">
                        <div className="tapeRotated" style={{height: "var(--width)", width: "calc(var(--_size) * 4)", top: "calc(var(--_size) * 2)"}}/>
                        <div className="tapeRotated" style={{height: "var(--width)", width: "calc(var(--_size) * 4)", bottom: "calc(var(--_size) * -2)"}}/>
                        <div className="tape" style={{height: "calc(var(--_size) * 4)", width: "calc(var(--_size) * 4)", left: "45%", top: 0}}/>
                        <div className="tape" style={{height: "calc(var(--_size) * 4)", width: "calc(var(--_size) * 4)", left: "45%", bottom: 0}}/>
                        <span style={{
                          position: "absolute", 
                          right: `calc(var(--_size) * 2)`, 
                          top: `30%`
                        }}><CautionLabels packageData={packageData} exposeLabelData={exposeLabelData}/></span>
                    </div>
                </div>
            </div>
        )}
        { shape === "wrapped" && (
            <div className={packageSceneClassName} style={packageSceneStyle}>
                <div className="pkgTop">
                    <div className="mat"  style={{borderRadius: "calc(var(--_size) * 3)"}}>
                        <div className="tape" style={{height: "100%", width: "calc(var(--_size) * 4)", left: "45%"}}/>
                        <div className="tapeRotated" style={{height: "var(--width)", width: "calc(var(--_size) * 4)", top: "55%"}}/>
                        <span style={{ position: "absolute", left: `calc(var(--_size) * 1.5)`, top: `calc(var(--_size) * 1.5)` }}>
                          <PackageLabel packageData={packageData} exposeLabelData={exposeLabelData}/>
                        </span>
                        <div>
                          wrapped
                        </div>
                    </div>
                </div>
                <div className="pkgFront">
                    <div className="mat"  style={{borderRadius: "calc(var(--_size) * 3)"}}>
                        <div className="tape" style={{height: "100%", width: "calc(var(--_size) * 4)", left: "45%"}}/>
                        <span style={{
                          position: "absolute", 
                          right: `calc(var(--_size) * 2)`, 
                          top: `30%`
                        }}><CautionLabels packageData={packageData} exposeLabelData={exposeLabelData}/></span>
                    </div>
                </div>
            </div>
        )}
        { shape === "envelope" && (
            <div className={packageSceneClassName} style={packageSceneStyle}>
                <div className="pkgTop">
                    <div className="mat">
                        <div className="tape" />
                        <span style={{ position: "absolute", left: `calc(var(--_size) * 1.5)`, top: `calc(var(--_size) * 1.5)` }}>
                          <PackageLabel packageData={packageData} exposeLabelData={exposeLabelData}/>
                        </span>
                        <div>
                          envelope
                        </div>
                    </div>
                </div>
                <div className="pkgFront">
                    <div className="mat">
                        <span style={{
                          position: "absolute", 
                          right: `calc(var(--_size) * 2)`, 
                          top: `30%`
                        }}><CautionLabels packageData={packageData} exposeLabelData={exposeLabelData}/></span>
                    </div>
                </div>
            </div>
        )}
        { !["box", "wrapped", "envelope"].includes(shape) && (<div>SHAPE "{shape}" NOT SUPPORTED</div>)}
      </>
  )
  
  const PackageOpened = ({shape, isFlagged, packageSceneClassName, packageSceneStyle, packageData, exposeLabelData}) => (
      <>
            { shape === "box" && (
            <div className={`${packageSceneClassName}`} style={packageSceneStyle}>
                <span style={{ position: "absolute", left: `calc(var(--_size) * 1.5)`, top: `calc(var(--_size) * 1.5)` }}>
                  <PackageLabel packageData={packageData} exposeLabelData={exposeLabelData}/>
                </span>
            </div>
        )}
        { shape === "wrapped" && (
            <div className={packageSceneClassName} style={packageSceneStyle}>
                <span style={{ position: "absolute", left: `calc(var(--_size) * 1.5)`, top: `calc(var(--_size) * 1.5)` }}>
                  <PackageLabel packageData={packageData} exposeLabelData={exposeLabelData}/>
                </span>
            </div>
        )}
        { shape === "envelope" && (
            <div className={packageSceneClassName} style={packageSceneStyle}>
                <span style={{ position: "absolute", left: `calc(var(--_size) * 1.5)`, top: `calc(var(--_size) * 1.5)` }}>
                  <PackageLabel packageData={packageData} exposeLabelData={exposeLabelData}/>
                </span>
            </div>
        )}
        { !["box", "wrapped", "envelope"].includes(shape) && (<div>SHAPE "{shape}" NOT SUPPORTED</div>)}
      </>
  )

export default Package;
