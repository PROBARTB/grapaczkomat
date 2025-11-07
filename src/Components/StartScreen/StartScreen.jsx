import { useState } from "react";
import TripleSlider from "../UI/TripleSlider/TripleSlider";
import "./StartScreen.css"

import { ITEMS_TYPES, PACZKOMAT_VARIANTS, INFO_TYPES } from "../../Game/Constants.mjs";
import DragSelectInput from "../UI/DragSelectInput/DragSelectInput";
import InputField from "../UI/InputField/InputField";
import LiquidGlassElement from "../UI/LiquidGlassElement/LiquidGlassElement";
import PaczkomatSimplified from "../PaczkomatMachine/Paczkomat/PaczkomatSimplified";
import Button from "../UI/Button/Button";
import { randomInRange } from "../../utils";

const StartScreen = ({ onGameCreate, error }) => {

// seed,
//   paczkomatData,                 // { layout, texture }
//   fillPercent = 60,
//   bombPercent = 10,
//   requestedItems = [],
//   requestedPackageInfos = [],
//   packageInfosSlotId = "info",
//   fillerItemsSlotId = "filler",
//   minWinningDistancePercent = 0.3,
//   minInfosRequiredPercent = 0.66, // ~20/30 infos
//   allowFakeInfos = false,
//   strict = true,
  
  // lockerFillRatios
  const [bounds, setBounds] = useState([25, 65]);
  const lockerFillRatios = {
    bombPercent: bounds[0] - 0,
    emptyPercent: bounds[1] - bounds[0],
    fillPercent: 100 - bounds[1],
  };

  const [time, setTime] = useState(5);

  const [selectedPaczkomat, setSelectedPaczkomat] = useState(0);

  const [seed, setSeed] = useState(Math.floor(Math.random() * 10000000000));

  const availableItemTypes = ITEMS_TYPES.filter(i => !["packageInfo", "fillerItem"].includes(i));
  const [selectedItemTypes, setSelectedItemTypes] = useState(availableItemTypes);

    const [startingItems, setStartingItems] = useState([]);

    const [selectedPackageInfos, setSelectedPackageInfos] = useState(INFO_TYPES);


    const onStart = () => {
        //console.log(PACZKOMAT_VARIANTS[selectedPaczkomat], PACZKOMAT_VARIANTS[selectedPaczkomat].textures.length - 1, randomInRange(0, PACZKOMAT_VARIANTS[selectedPaczkomat].textures.length - 1), PACZKOMAT_VARIANTS[selectedPaczkomat].textures[randomInRange(0, PACZKOMAT_VARIANTS[selectedPaczkomat].textures.length - 1)])
        const roundConfig = {
            seed: seed ? seed : Math.floor(Math.random() * 10000000000),
            paczkomatData: { 
                layout: PACZKOMAT_VARIANTS[selectedPaczkomat].layout,
                texture: PACZKOMAT_VARIANTS[selectedPaczkomat].textures[Math.round(randomInRange(0, PACZKOMAT_VARIANTS[selectedPaczkomat].textures.length - 1))],
                detailDesign: PACZKOMAT_VARIANTS[selectedPaczkomat].detailDesign
            },
            fillPercent: lockerFillRatios.fillPercent,
            bombPercent: lockerFillRatios.bombPercent,
            requestedItems: selectedItemTypes.map(i => ({ type: i, slotId: "ZTMStrefaI"})),
            requestedPackageInfos: selectedPackageInfos,
            packageInfosSlotId: "ZTMStrefaI",
            fillerItemsSlotId: "ZTMStrefaI",
            minWinningDistancePercent: 0.4,
            minInfosRequiredPercent: 0.66, // ~20/30 infos
            allowFakeInfos: false,
            strict: true,
            startingItems: startingItems.map((it, i) => ({ itemId: `INITIAL_${i}`, type: it})),
        }
        const roundTime = time * 60
        onGameCreate(roundConfig, roundTime);
    }

    return (
        <div className="startScreen">
            { error && (
                <div style={{position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "#bb4646ff"}}><h3>{error.error} : {error?.reason}</h3></div>
            )}
            <div className="blurreedBg"></div>
            <div className="startScreenContent">
                <div style={{display: "flex", alignItems: "end", gap: "1rem"}}>
                    <h2>The</h2>
                    <h1>Paczkomat</h1>
                    <h2>Game</h2>
                </div>
                <div className="contentContainer">
                    <h3>Select Paczkomat Layout</h3>
                    <LiquidGlassElement color="rgba(0, 0, 0, 0.25)">
                    <div style={{display: "flex", gap: "1rem", padding: "2rem"}}>
                        {PACZKOMAT_VARIANTS.map((v, i) => (
                            <div key={i} onClick={() => setSelectedPaczkomat(i)} style={{outline: selectedPaczkomat === i ? "0.3rem solid #ffee00ff" : "none", cursor: "pointer"}}>
                                <PaczkomatSimplified paczkomatData={{layout: v.layout, texture: v.textures[0], detailDesign: v.detailDesign}} lockersData={[]} styleSize="0.2rem" styleGap="1"/>
                            </div>
                        ))}
                    </div>
                    </LiquidGlassElement>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem", width: "100%"}}>
                    <div>
                        <h3>Set Locker Types Ocurrency</h3>
                        <LiquidGlassElement color="rgba(0, 0, 0, 0.25)">
                            <div style={{padding: "1rem"}}>
                                <TripleSlider min={0} max={100} values={bounds} onChange={setBounds} step={1} />
                                <div>💣 {lockerFillRatios["bombPercent"]}% 🚫 {lockerFillRatios["emptyPercent"]}% 📦 {lockerFillRatios["fillPercent"]}%</div>
                            </div>
                        </LiquidGlassElement>
                    </div>
                    <div>
                        <h3>Change Generator Seed</h3>
                        <LiquidGlassElement color="rgba(0, 0, 0, 0.25)">
                            <div style={{padding: "1rem"}}>
                                <InputField value={seed} onChange={setSeed} showCopy />
                            </div>
                        </LiquidGlassElement>
                    </div>
                    <div>
                        <h3>Set Round Time</h3>
                        <LiquidGlassElement color="rgba(0, 0, 0, 0.25)">
                            <div style={{padding: "1rem"}}>
                                <input type="range" value={time} onChange={(e) => setTime(e.target.value)} step={1} min={1} max={20}/>
                                <span>{time} min</span>
                            </div>
                        </LiquidGlassElement>
                    </div>
                </div>
                <div className="contentContainer">
                    <h3>Select Items Possible in Packages</h3>
                    <DragSelectInput
                        available={availableItemTypes}
                        selected={selectedItemTypes}
                        onChange={setSelectedItemTypes}
                    />
                </div>
                <div className="contentContainer">
                    <h3>Select Starting Items</h3>
                    <DragSelectInput
                        available={availableItemTypes}
                        selected={startingItems}
                        onChange={setStartingItems}
                    />
                </div>
                <div className="contentContainer">
                    <h3>Select Possible Package Infos</h3>
                    <DragSelectInput
                        available={INFO_TYPES}
                        selected={selectedPackageInfos}
                        onChange={setSelectedPackageInfos}
                    />
                </div>

                <div className="floating">
                        <Button text="START THE GAME" icon="start" onClick={onStart}/>
                </div>
            </div>
        </div>
    )
}

export default StartScreen;