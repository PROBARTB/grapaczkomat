import { useMemo, useCallback, useRef, useState, createContext, useContext } from "react";

const GameContext = createContext();
export const useGameContext = () => useContext(GameContext);

const GameDataContext = createContext();
export const useGameDataContext = () => useContext(GameDataContext);

const GameStateContext = createContext();
export const useGameStateContext = () => useContext(GameStateContext);

const FlaggedPackageContext = createContext();
export const useFlaggedPackageContext = () => useContext(FlaggedPackageContext);

const TimerContext = createContext();
export const useTimerContext = () => useContext(TimerContext);

const GameProvider = ({ gameData, ctxFunctions, ctxStates, children }) => {

  const dataCtxValue = useMemo(
    () => ({
      lockersData: gameData.lockers,
      packagesData: gameData.packages,
      packageInfosData: gameData.packageInfos,
      puzzlesData: gameData.puzzles,
      paczkomatData: gameData.paczkomat,
      itemsData: gameData.items,
      winningPackageId: gameData.winningPackageId,
      startingItemsData: gameData.startingItems,
    }),
    [gameData]
  );

  const gameCtxVal = useMemo(
    () => ({
      setFlaggedPackageId: ctxFunctions.setFlaggedPackageId,
      setGameState: ctxFunctions.setGameState,
      onGameEvent: ctxFunctions.onGameEvent,
      addTime: ctxFunctions.addTime,
      setTime: ctxFunctions.setTime,
    }),
    [ctxFunctions]
  );

  return (
    <GameDataContext.Provider value={dataCtxValue}>
      <GameContext.Provider value={gameCtxVal}>
        <GameStateContext.Provider value={ctxStates.gameState}>
          <FlaggedPackageContext.Provider value={ctxStates.flaggedPackageId}>
            <TimerContext.Provider value={ctxStates.timer}>
                {children}      
            </TimerContext.Provider>
          </FlaggedPackageContext.Provider>
        </GameStateContext.Provider>
      </GameContext.Provider>
    </GameDataContext.Provider>
  );
};

export default GameProvider;