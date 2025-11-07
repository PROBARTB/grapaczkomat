import React from "react";
import "./Package.css";
import VisualCode from "../../VisualCodes/VisualCode";
import { useInteractionsProviderContext } from "../../Providers/InteractionsProvider";

const PackageLabel = ({ packageData, exposeLabelData = false }) => {
  if (!packageData) return null;

  const { setHover, unsetHover } = useInteractionsProviderContext();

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

  const SIZE_MAP = {L: "C", M: "B", S: "A", XS: "XS"}
  const convertSize = (size) => {
    return SIZE_MAP[size];
  }

  let handleBarcodeMouseEnter;
  let handleBarcodeMouseLeave;
  let handleSquareCodeMouseEnter;
  let handleSquareCodeMouseLeave;
  if (exposeLabelData) {
    handleBarcodeMouseEnter = () => setHover({ type: ["barcode"], data: { id: id, barcode: barcode } });
    handleBarcodeMouseLeave = () => unsetHover(id);
    handleSquareCodeMouseEnter = () => setHover({ type: ["squareCode"], data: { id: id, squareCode: squareCode } });
    handleSquareCodeMouseLeave = () => unsetHover(id);
  }

  const className = ["package", `size-${size}`, `material-${material}`].join(" ");

  return (
      <div className="packageLabel zoomTarget">
        <div className="grid">
        <div className="labelSection">
          <span className="textSmall">Rejon kurierski:</span>
          <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "center", alignItems: "center"}}>
            <span className="textLarge">{courierRegion}</span>
          </div>
        </div>
        <div className="labelSection" style={{gridColumn: "span 2", display: "flex", alignItems: "center"}}>
          <img className="inpostLogoBlack" src="/inpostlogoblack.png"/>
        </div>
        <div className="labelSection">
          <span className="textSmall">Destynacja:</span>
          <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "start", alignItems: "center"}}>
            <div>
              <span className="textMedium">{destinationCountry}/</span>
              <span className="textLarge">{destinationPoint}</span>
            </div>
          </div>
        </div>
        <div className="labelSection">
          <span className="textMedium">COD {COD}</span>
        </div>
        <div className="labelSection">
        </div>
        <div className="labelSection">
          <span className="textSmall">PWW = {PWW}</span>
        </div>
        <div className="labelSection" style={{gridRow: 3, gridColumn: "span 4", flexDirection: "row", padding: "5% 0 2% 0"}}>
          <div style={{width: "50%", height: "100%", position: "relative"}}>
            <div style={{rotate: "90deg", display: "flex", flexDirection: "column", alignItems: "start", position: "absolute", bottom: "100%", left: "0", transformOrigin: "left bottom"}}>
            {/* <span><Barcode type="CODE-128" data={barcode} height="100" width="2.5"/></span> */}
              <div style={{width: "calc(var(--_size) * 11)", height: "calc(var(--_size) * 5)", margin: "calc(var(--_size) * 0.3)"}}>
                <span 
                  onMouseEnter={handleBarcodeMouseEnter}
                  onMouseLeave={handleBarcodeMouseLeave}
                ><VisualCode type="barcode" data={barcode}/></span>
              </div>
            <div style={{display: "flex", padding: "calc(var(--_size) * 0.2)"}}>
              <span style={{ fontWeight: "750", fontSize: "calc(var(--_size) * 0.8)", lineHeight: "calc(var(--_size) * 0.8)"}}>{number}</span>
              <span style={{ fontWeight: "750", fontSize: "calc(var(--_size) * 1.2)", lineHeight: "calc(var(--_size) * 1.2)"}}>{suffix}</span>
            </div>
            </div>
          </div>
          <div style={{width: "33%", display: "flex", flexDirection: "column", alignItems: "start", gap: "calc(var(--_size) * 0.5)"}}>
            <div style={{display: "flex", flexDirection: "column", marginBottom: "calc(var(--_size) * 0.5)"}}>
              <span className="textSmall">Nadawca:</span>
              <span className="textMedium">{sender}</span>
            </div>
            <div style={{display: "flex", flexDirection: "column"}}>
              <span className="textSmall">Odbiorca:</span>
              <span className="textLarge">{recipient}</span>
              <span className="textSmall">{recipientAddressLine1}</span>
              <span className="textSmall">{recipientAddressLine2}</span>
              <span className="textSmall">tel. *** **{phoneNumber.slice(-4)}</span>
            </div>
            <div style={{width: "100%", display: "flex", background: "black", padding: "calc(var(--_size) * 0.15)"}}>
              <div style={{width: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "white", padding: "calc(var(--_size) * 0.1) calc(var(--_size) * 0.3)"}}>
                <span className="textMedium">GABARYT</span>
              </div>
              <span style={{color: "white", padding: "calc(var(--_size) * 0.2) calc(var(--_size) * 0.5)"}} className="textLarge">{convertSize(size)}</span>
            </div>
            <div style={{width: "100%", display: "flex", justifyContent: "end"}}>
              <div style={{width: "calc(var(--_size) * 3)", height: "calc(var(--_size) * 3)"}}>
                <span
                  onMouseEnter={handleSquareCodeMouseEnter}
                  onMouseLeave={handleSquareCodeMouseLeave}
                ><VisualCode type="dataMatrix" data={squareCode}/></span>
              </div>
            </div>
          </div>
        </div>
        <div className="labelSection" style={{gridRow: 4, gridColumn: "span 4", flexDirection: "row", justifyContent: "space-between"}}>
          <div style={{display: "flex", flexDirection: "column", justifyContent: "space-between"}}>
            <span className="textMedium">Uwagi nadawcy:</span>
            <span className="textSmall" style={{height: "calc(var(--_size) * 4)"}}>{remarks}</span>
          </div>
          <div style={{display: "flex", flexDirection: "column", justifyContent: "space-between"}}>
            <span className="textMedium">Nr ref: Dodatkowe informacje</span>
            <span className="textSmall" style={{height: "calc(var(--_size) * 4)"}}>{remarks}</span>
          </div>
        </div>
      </div>
      </div>
  );
};

export default PackageLabel;
