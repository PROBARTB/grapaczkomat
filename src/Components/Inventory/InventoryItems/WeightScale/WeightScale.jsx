import React, { useState, forwardRef, useImperativeHandle } from "react";
import { useHoverTargetContext } from "../../../Providers/InteractionsProvider";

const WeightScale = forwardRef(({}, ref) => {

    const hoverTarget = useHoverTargetContext();

    const [mesuredWeight, setMesuredWeight] = useState(null);

    useImperativeHandle(ref, () => ({
        onUse: () => {
            // console.log(interactionHoverTarget, interactionHoverTarget?.type, interactionHoverTarget?.weight)
            if (hoverTarget?.type.includes("package") && hoverTarget.data.weight) {
                setMesuredWeight(hoverTarget.data.weight);
            }
        }
    }));

    return (
        <div 
            style={{width: "100px", height: "100px", background: "#4a816fff"}}
        >
            Weight scale {mesuredWeight} kg
        </div>
    )
});

export default WeightScale;