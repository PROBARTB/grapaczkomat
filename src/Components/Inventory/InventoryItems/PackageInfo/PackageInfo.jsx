import React, { useState, forwardRef, useImperativeHandle } from "react";
import { useGameDataContext } from "../../../Providers/GameProvider";

const PackageInfo = forwardRef(({ packageId, infoType}, ref) => {

    const { packageInfosData } = useGameDataContext();

    let info;
    if (!packageInfosData[packageId] || !packageInfosData[packageId][infoType]) info = `No data found for info ${packageId}:${infoType}`;
    else info = packageInfosData[packageId][infoType];

    return (
        <div className="inventoryItemScene" style={{"--_height": "20"}}>
            <div className="inventoryItemBody">
                <img src="/items/packageinfo.png" style={{height: "100%"}}/>
                <div style={{width: "100%", height: "100%", position: "absolute", top: 0, left: 0, display: "flex", justifyContent: "center", alignItems: "center"}}>
                <span style={{fontFamily: `"Zeyada", cursive`, fontWeight: "700", fontStyle: "bold", fontSize: "calc(var(--_size) * 3)", color: "black"}}>
                    {info}
                </span>
                </div>
            </div>
        </div>
    )
});

export default PackageInfo