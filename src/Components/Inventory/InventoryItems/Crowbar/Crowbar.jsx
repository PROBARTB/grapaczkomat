import React, { useState, forwardRef, useImperativeHandle } from "react";
import { useOpenLocker } from "../../../PaczkomatMachine/Paczkomat/Paczkomat";
import { useHoverTargetContext } from "../../../Providers/InteractionsProvider";

const Crowbar = forwardRef(({}, ref) => {

    const hoverTarget = useHoverTargetContext();

    useImperativeHandle(ref, () => ({
        onUse: () => {
            if (hoverTarget?.type.includes("locker") && hoverTarget.data.lockerNumber) {
                useOpenLocker(hoverTarget.data.lockerNumber);
            }
        }
    }));

    return (
        <div className="inventoryItemScene" style={{"--_height": "50"}}>
            <div className="inventoryItemBody">
                <img src="/items/crowbar.png" alt="crowbar" draggable={false}/>
            </div>
        </div>
    )
});

export default Crowbar