import React from "react";
import "./Package.css";

const CautionLabels = ({ packageData, exposeLabelData = false }) => {
  if (!packageData) return null;

  const {
    fragile,
    thisSideUp,
    keepDry,
  } = packageData;

  return (
      <div className="CautionLabels zoomTarget" style={{width: "calc(var(--_size) * 20)"}}>
        { thisSideUp && (
          <img src="/packages/label-thissideup.jpg" alt="this side up label" draggable={false} style={{width: "calc(var(--_size) * 6)"}}/>
        ) }
        { fragile && (
          <img src="/packages/label-fragile.jpg" alt="this side up label" draggable={false} style={{width: "calc(var(--_size) * 6)"}}/>
        ) }
        { keepDry && (
          <img src="/packages/label-keepdry.jpg" alt="this side up label" draggable={false} style={{width: "calc(var(--_size) * 6)"}}/>
        ) }
      </div>
  );
};

export default CautionLabels;
