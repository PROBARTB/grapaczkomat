import React, { useState, forwardRef, useImperativeHandle } from "react";
import { useHoverTargetContext } from "../../../Providers/InteractionsProvider";

const BarcodeReader = forwardRef(({}, ref) => {

    const hoverTarget = useHoverTargetContext();

    const [scannedCode, setScannedCode] = useState(null);

    useImperativeHandle(ref, () => ({
        onUse: () => {
            if (hoverTarget?.type.includes("barcode") && hoverTarget.data.barcode) {
                setScannedCode(hoverTarget.data.barcode);
            }
        }
    }));

    return (
        <div 
            style={{width: "100px", height: "100px", background: "#465ecaff"}}
        >
            Barcode reader {scannedCode}
        </div>
    )
});

export default BarcodeReader