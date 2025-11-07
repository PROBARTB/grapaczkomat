import React, { useState, createContext, useContext, useCallback, useEffect } from "react";
import Paczkomat from "../PaczkomatMachine/Paczkomat/Paczkomat";
import "./Game.css";
import ZoomContainer from "../UI/ZoomContainer/ZoomContainer";
import PackageController from "../Packages/PackageController/PackageController";
import PackageSlot from "../Packages/PackageSlot/PackageSlot";
import PackageZone from "../Packages/PackageZone/PackageZone";
import { useDebugContext } from "../Debug/Debug";



  //
  import PackageViewTEST from "../Packages/TEST/PackageViewTEST";
import PackageSlot_fortesting from "../Packages/TEST/PackageSlot_fortesting";
import InventoryController from "../Inventory/InventoryController/InventoryController";
import PackageAndInventoryZone from "../Packages/PackageZone/PackageAndInventoryZone";
import Button from "../UI/Button/Button";
import InteractionsProvider from "../Providers/InteractionsProvider";
import GameProvider, { useGameContext, useGameStateContext } from "../Providers/GameProvider";
import TimeBar from "./TimeBar";
import { useTimer } from "../../utils";
import { useAppContext } from "../../App";
import LiquidGlassElement from "../UI/LiquidGlassElement/LiquidGlassElement";
  //
  


const Game = ({ gameData, roundTime }) => {
  useEffect(() => {
     console.log(gameData);
  }, []);

  const { setShowDebug, debugPackageTest, debugZoomContainerTest } = useDebugContext();
  const [TESTpackagePerspective, setTESTpackagePerspective] = useState(0);
  
  

  /* TO DO
    ✅ cursorFree state
    ✅ otwieranie paczki
    ✅ oznaczanie paczki
    ✅ item informacji
    ✅ item wagi
    ✅ taśma i fragile, thisideup na pudełkach
    ✅ dodac filler itemy
    ✅ ujednolicenie hovertargetów do jednego hovertarget z typami
    ✅ trzeba zmienić całą tę logikę hovertargetów - przy podniesieniu paczki ze slotu nie ustawia się, bo przy hoverze slot jest pełny.
    ✅ poprawić hoverTargety, bo nadal coś problem
    poprawić wydajność bo jest tragiczna, trzeba ograniczyć rerendery
    ✅ REACT JEST GŁUPI. Zmarnowałem cały dzień i zamiast polepszyć to jeszcze pogorszyłem wydajność. Nie polecam tej biblioteki.
    może coś z tego się nada do stanów: https://copilot.microsoft.com/shares/Ee5ZBpAdD65ZhkWCZ7AHZ
    ✅ generartor rund
    ekran startowy
    pasek czasu
    ekran wygranej i przegranej
    menu
    poprawić zoomcontainer - na chromium to nadal wszystko dostaje raka po zbliżeniu
    animacja łomu i innych itemów
    paczka po otwarciu wygląd
    dodac wygląd itemów scanerów i wagi
    ulepszenie designu paczkomatu

    floating toast z akcją obecnego targetu
    zapisywanie stanów -> https://copilot.microsoft.com/shares/SDDBSvLUbeppAV5p85AHs
  */

  const { onReturnToStartScreen } = useAppContext();

  const [gameState, setGameState] = useState({ state: "welcome" });
  const [flaggedPackageId, setFlaggedPackageId] = useState(null);
  useEffect(() => {console.log(flaggedPackageId)},[flaggedPackageId]);


  const timer = useTimer("down", roundTime, () => onGameEvent({ type: "timeEnd" }) );


  const onGameEvent = useCallback(
    (event) => {
      if (event.type === "startGame") {
        setGameState({ state: "playing" });
        timer.reset(120);
        timer.start();
      }
      else if (event.type === "pauseGame") {
        setGameState({ state: "paused" });
        timer.pause();
      }
      else if (event.type === "resumeGame") {
        setGameState({ state: "playing" });
        timer.resume();
      }
      else if (event.type === "gameEnd") {
        setGameState({ state: "gameEnd" });
        onReturnToStartScreen();
      }
      else if (event.type === "bombExplosion") {
        setGameState({ state: "gameOver", reason: "bombExplosion" });
        timer.pause();
      }
      else if (event.type === "openedWinningPackage") {
        console.log("openedWinningPackage");
        setGameState({ state: "gameOver", reason: "openedWinningPackage" });
        timer.pause();
      }
      else if (event.type === "timeEnd") {
        if (flaggedPackageId === gameData.winningPackageId) setGameState({ state: "win" });
        else if (flaggedPackageId === null) setGameState({ state: "gameOver", reason: "timeEnd" });
        else setGameState({ state: "gameOver", reason: "timeEndWrongPackage" });
      }
      else if (event.type === "endManual") {
        if (flaggedPackageId === gameData.winningPackageId) setGameState({ state: "win" });
        else setGameState({ state: "gameOver", reason: "timeEndWrongPackage" });
      }
      else console.error(`unknown game event ${event?.type} cannot be handled`);
    },
    [timer.pause, timer.reset, timer.resume, timer.start]
  );

  const ctxStates = {
    timer,
    gameState,
    flaggedPackageId
  }
  const ctxFunctions = {
    setFlaggedPackageId,
    setGameState,
    onGameEvent,
    addTime: timer.addTime,
    setTime: timer.setTime,
  }



  return (
    <InteractionsProvider>
      <GameProvider gameData={gameData} ctxStates={ctxStates} ctxFunctions={ctxFunctions}>
      <div className="game">
        {debugPackageTest && (
            <div style={{position: "absolute", top: "200px", left: "200px", zIndex: "10"}}>
                <PackageController packagesData={packagesData}> <div style={{ display: 'flex', gap: "2rem"}}> <PackageSlot_fortesting slotId="slot-A" slotSize="L" initialPackageId="1" /> <PackageSlot_fortesting slotId="slot-B" slotSize="L"/> <PackageSlot_fortesting slotId="slot-C" slotSize="M" initialPackageId="2"/> </div> <div style={{ display: 'flex', gap: "2rem", height: "500px", width: "1800px"}}> <PackageZone zoneId="zone-1"> <div style={{ position: 'absolute', right: 8, top: 8, fontSize: 12, color: '#666' }}> Drop packages anywhere inside </div> </PackageZone> <PackageZone zoneId="zone-1"> <div style={{ position: 'absolute', right: 8, top: 8, fontSize: 12, color: '#666' }}> Drop packages anywhere inside </div> </PackageZone> <PackageZone zoneId="zone-2"> <div style={{ position: 'absolute', right: 8, top: 8, fontSize: 12, color: '#666' }}> Drop packages anywhere inside </div> </PackageZone> </div> <input type="range" min="0" max="1" step="0.01" value={TESTpackagePerspective} onChange={(e) => setTESTpackagePerspective(e.target.value)}/>{TESTpackagePerspective} <div style={{ backgroundColor: "#4d725dff", display: "flex", gap: 24, alignItems: "flex-end" }}> <PackageViewTEST shape="box" material="cardboard-grey" tapeColor="brown" width={"220px"} height={"130px"} depth={"90px"} view={TESTpackagePerspective} labelFront={<div></div>} labelTop={<div></div>} /> <PackageViewTEST shape="wrapped" material="bubblewrap" tapeColor="white" width={"220px"} height={"120px"} depth={"85px"} view={TESTpackagePerspective} labelFront={<div></div>} labelTop={<div></div>} /> <PackageViewTEST shape="envelope" material="stretchfilm" tapeColor="transparent" width={"240px"} height={"110px"} depth={"65px"} view={TESTpackagePerspective} labelFront={<div></div>} labelTop={<div></div>} /> </div> </PackageController>
            </div>
        )}

        <div className="topBar">
          <div className="section left">
            <Button icon="frame_bug" tooltip="Debug Overlay" onClick={() => setShowDebug((prev) => !prev)}/>
            <Button icon="menu" onClick={() => onGameEvent({ type: "pauseGame" })}/>
          </div>
          <div className="section center">
            <TimeBar/>
            { flaggedPackageId && (
              <Button text="Jestem pewnien wyboru" onClick={() => onGameEvent({type: "endManual"})}></Button>
            )}
          </div>
        </div>

        <ZoomContainer>
          { debugZoomContainerTest && ( <> <div style={{width: "400px", height: "400px", background: "#333", display: "flex", justifyContent: "center", alignItems: "center"}}> <div className="zoomTarget" style={{width: "300px", height: "300px", background: "#fff"}}></div> </div> <div style={{width: "400px", height: "400px", background: "#333", display: "flex", justifyContent: "center", alignItems: "center"}}> <div className="zoomTarget" style={{width: "100px", height: "100px", background: "#fff"}}></div> </div> </> )}
          
          {/* ACTUAL GAME */}
          <InventoryController>
          <PackageController>
            <div className="mainGameWindowContainer">
              <div className="mainGameWindow">
                <div className="gamePaczkomatSpace">
                  <Paczkomat
                      paczkomatData={gameData.paczkomatData}
                      lockersData={gameData.lockers}
                      styleSize="2rem"
                  />
                </div>
                <div className="gameZoneSpace">
                  <div style={{ position: "relative", width: "100%", height: "100%"}}>
                  <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", clipPath: "polygon(5% 0, 95% 0, 100% 100%, 0 100%)", background: "#aaa" }}>
                  </div>
                  <div style={{ margin: "0 5%", width: "90%", height: "100%", backgroundColor: "rgba(33, 0, 33, 0.5)"}}>
                    <PackageAndInventoryZone zoneId="ZTMStrefaI" initialItems={gameData.startingItems}/>
                  </div></div>
                </div>
              </div>
            </div>
          </PackageController>
          </InventoryController>

        </ZoomContainer>

        {gameState.state === "gameOver" && (
          <div className="overlayContainer">
            <LiquidGlassElement color="rgba(0,0,0,0.25)">
            <div className="overlay">
              {gameState.reason === "bombExplosion" && (
                <>
                  <h1>Achtung!</h1>
                  <h1>💥</h1>
                  <h2>Wybuchła bomba w skrytce!</h2>
                </>
              )}
              {gameState.reason === "openedWinningPackage" && (
                <>
                  <h1>haha</h1>
                  <h1>👨🏿‍🌾</h1>
                  <h2>Otworzyłeś swoją paczkę. Teraz jest bezwartościowa.</h2>
                </>
              )}
              {gameState.reason === "timeEnd" && (
                <>
                  <h1>:(</h1>
                  <h1>⌛</h1>
                  <h2>Czas dobiegł końca</h2>
                </>
              )}
              {gameState.reason === "timeEndWrongPackage" && (
                <>
                  <h1>Przegrałeś!</h1>
                  <h1>🚫</h1>
                  <h2>Oznaczona paczka NIE była twoja!</h2>
                </>
              )}
              <Button icon="close" text="Go back to menu" onClick={() => onGameEvent({ type: "gameEnd" })}/>
            </div>
            </LiquidGlassElement>
          </div>
        )}
        {gameState.state === "win" && (
          <div className="overlayContainer">
            <LiquidGlassElement color="rgba(0,0,0,0.25)">
            <div className="overlay">
              <h1>Kongratulacje! Wygrałeś.</h1>
              <h1>🎉</h1>
              <h2>Nie wiem czy w ogóle da się to zrobić.</h2>
            </div>
            </LiquidGlassElement>
          </div>
        )}

        { gameState.state === "paused" && (
          <div className="overlayContainer">
            <LiquidGlassElement color="rgba(0,0,0,0.25)">
            <div className="menu">
              <h1>Game {gameData.seed}</h1>
              <h2>Paused <span className="material-symbols-outlined">pause</span></h2>
              <Button icon="resume" text="Resume" onClick={() => onGameEvent({ type: "resumeGame" })}/>
              <Button icon="close" text="Quit" onClick={() => onGameEvent({ type: "gameEnd" })}/>
            </div>
            </LiquidGlassElement>
          </div>
        )}
        { gameState.state === "welcome" && (
          <div className="overlayContainer">
            <div className="popupContainer">
            <LiquidGlassElement color="rgba(29, 29, 56, 0.2)">
            <div className="popup">
              <div>O nie, paczkomat nie działa! Musisz odlnaleźć swoją bardzo ważną paczkę. Informacje o niej dostaniesz rozpakowując paczki, ale uważaj, żeby nie rozpakować swojej. W kolejnych skrytkach znajdują się zagadki prowadzące do następnych. W niektórych skrytkach są bomby. Oto kod otwarcia pierwszej skrytki z nietwoją paczką: <b>{gameData.lockers.find(l => l.id === gameData.graphStartLockerId).openCodes[0]}</b></div>
              <Button icon="check" text="Understood" onClick={() => onGameEvent({ type: "startGame" })}/>
            </div>
            </LiquidGlassElement>
          </div>
          </div>
        )}
      </div>
      </GameProvider>
    </InteractionsProvider>
  );
};

export default Game;
