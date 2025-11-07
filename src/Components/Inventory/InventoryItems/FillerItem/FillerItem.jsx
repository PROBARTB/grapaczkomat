import React, { useState, forwardRef, useImperativeHandle } from "react";

const FillerItem = forwardRef(({ type }, ref) => {

    const TYPES_MAP = {
        "0": { alt: "Oranż", src: "/filleritems/0.png"},
        "1": { alt: "SOK", src: "/filleritems/1.png"},
        "2": { alt: "Pear Drink", src: "/filleritems/2.png"},
        "3": { alt: "Sad Tymek", src: "/filleritems/3.png"},
        "4": { alt: "Bolts", src: "/filleritems/4.png"},
    }
    const itemType = TYPES_MAP[type];

    if (!itemType) return <div>Unknown FillerItem type {type}</div>

    return (
        <div className="inventoryItemScene" style={{"--_height": "30"}}>
            <div className="inventoryItemBody">
                <img src={itemType.src} alt={itemType.alt} draggable={false} style={{width: "100%", height: "100%"}}/>
            </div>
        </div>
    )
});

export default FillerItem