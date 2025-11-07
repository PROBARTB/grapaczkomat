import React, { useEffect, useRef, useState } from "react";
import "./InventoryItem.css";

import ContextMenu from "../../UI/ContextMenu/ContextMenu";
import Button from "../../UI/Button/Button";

import Crowbar from '../InventoryItems/Crowbar/Crowbar';
import BarcodeReader from "../InventoryItems/BarcodeReader/BarcodeReader";
import SquareCodeReader from "../InventoryItems/SquareCodeReader/SquareCodeReader";
import WeightScale from "../InventoryItems/WeightScale/WeightScale";
import PackageInfo from "../InventoryItems/PackageInfo/PackageInfo";
import FillerItem from "../InventoryItems/FillerItem/FillerItem";
import { useInventoryProviderContext } from "../../Providers/InventoryProvider";
export const ITEMS_MAP = {
  crowbar: { component: Crowbar, props: {}},
  barcodeReader: { component: BarcodeReader, props: {}},
  squareCodeReader: { component: SquareCodeReader, props: {}},
  weightScale: { component: WeightScale, props: {}},
  packageInfo: { component: PackageInfo, props: {}},
  fillerItem: { component: FillerItem, props: {}}
}

const InventoryItem = ({styleSize, view, viewType = "normal", id, type, props, actualItemRef}) => {

    // useEffect(() => {
    //     console.log("ITEM", styleSize, view, id, type, props);
    // }, [id, type, props]);

    const itemRef = useRef(null);

    const { selectItem, setInspectedItemId } = useInventoryProviderContext();

    const onClick = e => {
        const rect = itemRef.current.getBoundingClientRect();
        selectItem(id, e.clientX, e.clientY, rect);
        e.stopPropagation();
    };

    const itemDef = ITEMS_MAP[type];
    if (!itemDef) {
        return <div>Unknown item type: {type}</div>;
    }
    const ItemComponent = itemDef.component;
    const mergedProps = { ...itemDef.props, ...props };

    const [contextMenu, setContextMenu] = useState(null);
    let handleContextMenu;
    if (viewType === "normal") {
        handleContextMenu = (e) => {
            
            e.preventDefault();
            // if (!cursorFree) return;
            console.log("DDDWDFF")
            setContextMenu({ x: e.clientX, y: e.clientY});
        }
    }
    return (
        <div 
            onContextMenu={handleContextMenu}
            onMouseLeave={() => setContextMenu(null)}
        >
        <div
            className="inventoryItem"
            ref={itemRef}
            onClick={onClick}
            style={{ "--_size": styleSize, "--_view": view }}
        >
            <ItemComponent ref={actualItemRef} {...mergedProps} />
        </div>
        <ContextMenu pos={contextMenu} on={contextMenu}>
                <Button name="inspect" icon="feature_search" tooltip="Inspect" onClick={() => setInspectedItemId(id)}/>
        </ContextMenu>
        </div>
    )
}

export default InventoryItem