import React, { useState, forwardRef, useImperativeHandle } from "react";
import { useHoverTargetContext } from "../../../Providers/InteractionsProvider";

const SquareCodeReader = forwardRef(({}, ref) => {

    const hoverTarget = useHoverTargetContext();

    const [scannedCode, setScannedCode] = useState(null);

    useImperativeHandle(ref, () => ({
        onUse: () => {
            if (hoverTarget?.type.includes("squareCode") && hoverTarget.data.squareCode) {
                // console.log(interactionHoverTarget, interactionHoverTarget?.type, interactionHoverTarget?.squareCode)
                setScannedCode(hoverTarget.data.squareCode);
            }
        }
    }));

    return (
        <div 
            style={{width: "100px", height: "100px", background: "#46a0caff"}}
        >
            squareCode reader {scannedCode}
        </div>
    )
});

export default SquareCodeReader