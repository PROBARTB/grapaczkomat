import { useState, useEffect , createContext, useContext } from 'react';
import './App.css';
import "./liquidGlass.css";

import Game from './Components/Game/Game.jsx';
import Debug from './Components/Debug/Debug.jsx';


import { generateGameRound } from './Game/RoundGenerator.mjs';
import StartScreen from './Components/StartScreen/StartScreen.jsx';

const AppContext = createContext();
export const useAppContext = () => useContext(AppContext);


function App() {
  const [appState, setAppState] = useState("startScreen");
  const [error, setError] = useState(null);

// old test data
const dataJson = {
  lockers: [
    {
      "number": "A1",
      "openCodes": ["184204", "483024"],
      "type": "full",
      "coords": { "col": 0, "row": 0 },
      "size": "L",
      "packageID": "1",
      "puzzleIDs": ["11", "111"]
    },
    {
      "number": "AB723",
      "openCodes": ["735500", "102634"],
      "type": "full",
      "coords": { "col": 3, "row": 10 },
      "size": "L",
      "packageID": "2",
      "puzzleIDs": ["12"]
    },
    {
      "number": "UP244",
      "openCodes": ["012834", "192931"],
      "type": "full",
      "coords": { "col": 8, "row": 4 },
      "size": "M",
      "packageID": "3",
      "puzzleIDs": ["13"]
    },
    {
      "number": "NG284",
      "openCodes": ["999999"],
      "type": "bomb",
      "coords": { "col": 6, "row": 4 },
      "size": "S",
    },
    {
      "number": "AGH1",
      "openCodes": ["213700"],
      "type": "full",
      "coords": { "col": 5, "row": 8 },
      "size": "S",
      "packageID": "2",
      "puzzleIDs": ["14", "144"]
    }
  ],
  puzzles: [
    {
      "id": "11",
      "difficulty": "easy",
      "prompt": "Zsumuj kody ASCII liter: 86 + 89 + 75 + 90 + 89 + 72 + 70 + 71 + 71",
      "hint": "odczytaj litery z sum rozbitych na składniki",
      "solution": "AB723"
    },
    {
      "id": "111",
      "difficulty": "hard",
      "prompt": "Rozwiąż szyfr i wpisz kod w panelu",
      "hint": "Cezar +3",
      "solution": "735500"
    },
    {
      "id": "14",
      "difficulty": "easy",
      "prompt": "Cwertyk, Cwertyk, powiedz mi, ile grypsów piszę Ci>",
      "hint": "grypss",
      "solution": "AB723"
    },
    {
      "id": "144",
      "difficulty": "hard",
      "prompt": "Zsumuj kody ASCII liter: 86 + 89 + 75 + 90 + 89 + 72 + 70 + 71 + 71",
      "hint": "odczytaj litery z sum rozbitych na składniki",
      "solution": "735500"
    }
  ],
  packages: [
    {
      id: "1",
      size: "L",
      shape: "box",
      weight: "25.3", 
      material: "stretchfilm",  
      tapeColor: "transparent",
      fragile: "true",
      thisSideUp: "true",
      keepDry: "true",
      courierRegion: "G18",
      destination: "PL/GD3",
      COD: "1000.00",
      PWW: "false",
      sender: "Firma Żydzik-Gas",
      recipient: "GDY68M",
      recipientAddressLine1: "Cwertyka 56",
      recipientAddressLine2: "81-183 Gdynia",
      phoneNumber: "213769420",
      number: "63055289838118333459",
      suffix: "8990",
      barcode: "1981323484",
      squareCode: "2899026451",
      remarks: null,
      refNumber: "37324",
      lootIds: ["2", "3"],
    },
    {
      id: "2",
      size: "S",
      shape: "box",
      weight: "11.1", 
      material: "stretchfilm",  
      tapeColor: "brown",
      fragile: "false",
      thisSideUp: "false",
      courierRegion: "G09",
      destination: "PL/HG5",
      COD: "1000.00",
      PWW: "false",
      sender: "Rafał Trzaskowski",
      recipient: "HGH923",
      recipientAddressLine1: "Łączna 43",
      recipientAddressLine2: "21-137 Lipinki Łużyckie",
      phoneNumber: "213769420",
      number: "123528333400099838118",
      suffix: "9932",
      barcode: "1981317402",
      squareCode: "2894519275",
      remarks: null,
      refNumber: "34245",
      lootIds: ["1"],
    }
  ],
  items: [
    { id: "1", type: "packageInfo", props: {}, slotId: "ZTMStrefaI"},
    { id: "2", type: "crowbar", props: {}, slotId: "ZTMStrefaI"},
    { id: "3", type: "fillerItem", props: { type: "0"}, slotId: "ZTMStrefaI"}
  ]
}

// const itemsInput = [
//   { type: "crowbar", slotId: "ZTMStrefaI" },
//   { type: "screwdriver", slotId: "ZTMStrefaI" },
//   { type: "tapeCutter", slotId: "ZTMStrefaI" },
//   { type: "magnetKey", slotId: "ZTMStrefaI" },
// ];

// const result = generateGameRound({
//   seed: "Bartosz-Seed-002",
//   layout: paczkomatDataTemp.layout,
//   fillPercent: 65,
//   bombPercent: 12,
//   itemsInput,
//   minWinningDistance: 4,
// });


  /* round:
    paczkomat,
    lockers,
    puzzles,
    packages,
    items,
    winningPackageId,
    packageInfos,
    graphStartLockerId,
    startingItems
  */
  const [round, setRound] = useState(null);
  const [roundTime, setRoundTime] = useState(null);

  const onGameCreate = (config, time) => {
    setError(null);
    const result = generateGameRound(config);
    console.log("Generating round success:", result.success, result?.reason);
    if (result.success === false) {
      console.log(config);
      setError({error: "Error while generating Round", reason: result?.reason});
      return;
    }

    console.log(result.round);
    setRound(result.round);
    setRoundTime(time);

    setAppState("game");
  }

  const onReturnToStartScreen = () => {
    setAppState("startScreen");
  }


  return (
    <>
      <AppContext.Provider value={{ onReturnToStartScreen }}>
        <Debug>
          { appState === "startScreen" && (
            <StartScreen onGameCreate={onGameCreate} error={error}/>
          )}
          { appState === "game" && (
            <Game
              gameData={round}
              roundTime={roundTime}
            />
          )}
        </Debug>
      </AppContext.Provider>
    </>
  )
}

export default App
