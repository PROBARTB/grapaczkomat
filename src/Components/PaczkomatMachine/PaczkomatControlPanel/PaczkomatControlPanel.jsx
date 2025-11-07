import React, { useState, useRef } from "react";
import { useDebugContext } from "../../Debug/Debug";
import "./PaczkomatControlPanel.css";
import { useOpenLocker, useIsAnyLockerOpen } from "../Paczkomat/Paczkomat";
import { wait, usePrevious, useTimer } from "../../../utils";

const PaczkomatControlPanel = ({ lockersData }) => {
  const { debugPaczkomatControl } = useDebugContext();

  const [screenLayout, setScreenLayout] = useState("");
  const prevScreenLayout = usePrevious(screenLayout);

  const selectLayout = async(l) => {
    await wait(200); // delay because works too fast :)
    setScreenLayout(l);
  } 

  const timer = useTimer();

  const [code, setCode] = useState("");
  const [feedback, setFeedback] = useState(null); // { success:bool, msg:string, errcode:int }

  const addToCode = (d) => { if(code.length <= (6 - d.length)) setCode((prev) => prev + d) };

  const reset = () => {
    setFeedback("");
    setCode("");
    timer.reset();
  }

  const findLockerByOpenCode = (code) => {
    return lockersData.find(
      (l) => Array.isArray(l.openCodes) && l.openCodes.includes(code)
    );
  }

  const handleTryOpen = async () => {
    setScreenLayout("loading");
    await wait(2567);

    if(useIsAnyLockerOpen()) {
      setFeedback({ success: false, msg: "Wszystkie skrytki nie są zamknięte", errcode: -529 });
      setScreenLayout("error");
      return;
    }

    const trimmed = code.trim();
    if (!trimmed) {
      setFeedback({ success: false, msg: "Enter a code", errcode: -121 });
      setScreenLayout("error");
      return;
    }

    const matchedLocker = findLockerByOpenCode(trimmed);
    if (!matchedLocker) {
      setFeedback({ success: false, msg: "Niepoprawny kod", errcode: -107 });
      setScreenLayout("authError");
      return;
    }

    const { result, resolveOnClose } = useOpenLocker(matchedLocker.number, "PaczkomatControlPanel");
    if (result?.success) {
      setFeedback({ success: true, msg: `Otwarto skrytkę ${matchedLocker.number}` });
      setScreenLayout("pickupOpened");
      setCode("");
    } else {
      setFeedback({ success: false, msg: "Nie udało się otworzyć skrytki. Spróbuj ponownie lub skontaktuj się z działem pomocy", errcode: -292 });
      setScreenLayout("error");
      console.error(`Failed to open locker ${matchedLocker.number}`);
    }

    resolveOnClose.then( async () => {
      await wait(200);
      setScreenLayout("loading");
      await wait(300);

      endPickup();
    });
  };

  const startPickup = async () => {
    selectLayout("pickupInput");
    await wait(200);
    reset();
    timer.start();
  }
  const endPickup = () => {
    timer.stop();
    selectLayout("pickupClosed");
  }

  return (
    <div className="paczkomatControlPanel">
      {debugPaczkomatControl && (
        <div>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter open code"
            style={{width: "100%"}}
          />
          <button onClick={() => useOpenLocker(findLockerByOpenCode(code).number, "PaczkomatControlPanelDEBUG")}>Oben</button>
          {feedback && (
            <div className={`feedback ${feedback.success ? "ok" : "err"}`}>
              {feedback.msg}
            </div>
          )}
          {timer.time}
        </div>
      )}

      <div className="screen zoomTarget">
        { screenLayout === "" && (
        <div className="screenLayout">
          <img className="inpostLogo" src="/inpostlogowhite.png"/>
          <h2>Co dziś załatwimy?</h2>
          <div className="containerCenter">
          <div className="btnGroup">
            <button className="biggerBtn right" onClick={() => selectLayout("notImplemented")}>Nadaj paczkę</button>
            <button className="biggerBtn right" onClick={() => startPickup()}>Odbierz paczkę</button>
            <button className="secondaryBtn biggerBtn right" onClick={() => selectLayout("notImplemented")}>Jak nadawać ?</button>
            <button className="secondaryBtn biggerBtn right" onClick={() => selectLayout("notImplemented")}>Jak Odbierać ?</button>
          </div>
          </div>
          <div className="container">
            <img src="inpostpaczucha-lupa.png"/>
            <div>
              <p>Nie zaimplementowaliśmy kodów QR oraz języka angielskiego.</p>
            </div>
          </div>
        </div>
        )}
        { screenLayout === "pickupInput" && (
        <div className="screenLayout">
          <img className="inpostLogo" src="/inpostlogowhite.png"/>
          <div className="header">
            <h2>Podaj mi</h2>
            <h3>swoje cyferki</h3>
            <h4>Uwaga! Otworzy się skrytka.</h4>
          </div>
          <div className="container">
            <div className="inputContainerGroup">
              <div className="inputContainer">
                <h5>Numer telefonu:</h5>
                <div className="inputGroup">
                  <input readOnly type="text" value="+48 692 137 420"/>
                </div>
              </div>
              <div className="inputContainer">
                <h5>Kod odbioru:</h5>
                <div className="inputGroup">
                  <input readOnly type="text" value={code.slice(0, 3)}  className={code.length < 3 ? "active" : ""}></input>
                  <input readOnly type="text" value={code.slice(3)} className={code.length >= 3 ? "active" : ""}/>
                </div>
              </div>
            </div>
            <div className="inputPanel">
              <button onClick={() => addToCode("1")}>1</button>
              <button onClick={() => addToCode("2")}>2</button>
              <button onClick={() => addToCode("3")}>3</button>
              <button onClick={() => addToCode("4")}>4</button>
              <button onClick={() => addToCode("5")}>5</button>
              <button onClick={() => addToCode("6")}>6</button>
              <button onClick={() => addToCode("7")}>7</button>
              <button onClick={() => addToCode("8")}>8</button>
              <button onClick={() => addToCode("9")}>9</button>
              <button onClick={() => addToCode("0")}>0</button>
              <button className="backBtn" onClick={() => setCode((prev) => prev.slice(0, -1))}>&lt;-</button>
            </div>
          </div>
          <div className="container">
            <img src="inpostpaczucha.png"/>
            <div className="containerColumn">
              <div>
                <p>RADA:</p>
                <p>Odbierasz paczkę? No to życzę powodzenia.</p>
              </div>
            </div>
          </div>
          <div className="btnGroup">
            <button onClick={() => selectLayout("")} className="secondaryBtn left">Menu</button>
            <button onClick={() => code.length == 6 ? handleTryOpen() : setFeedback({success:false, msg:"Najpierw wpisz kod"})} className="right">Idę dalej</button>
          </div>
          <div className="container">
            {feedback && (
              <p className={feedback.success ? "feedbackSuccess" : "feedbackError"}>{feedback.msg}</p>
            )}
          </div>
        </div>
        )}
        { screenLayout === "loading" && (
        <div className="screenLayout">
          <img className="inpostLogo" src="/inpostlogowhite.png"/>
          <div className="containerCenter">
            <h4>Proszę czekać...</h4>
            <img src="/loading.gif"/>
          </div>
        </div>
        )}
        { screenLayout === "authError" && (
        <div className="screenLayout">
          <img className="inpostLogo" src="/inpostlogowhite.png"/>
          <h2>Błąd autoryzacji</h2>
          <div className="containerColumn">
            <h5>Sprawdź proszę, czy dane zostały wprowadzone poprawnie.</h5>
            <div className="btnGroup">
              <button onClick={() => selectLayout("pickupInput")} className="secondaryBtn left">Wróć</button>
            </div>
          </div>
        </div>
        )}
        { screenLayout === "error" && (
        <div className="screenLayout">
          <img className="inpostLogo" src="/inpostlogowhite.png"/>
          <h2>Błąd</h2>
          <p>Kod błędu: {feedback.errcode}</p>
          <div className="containerColumn">
            <p>{feedback.msg}</p>
            <div className="btnGroup">
              <button onClick={() => selectLayout("")} className="secondaryBtn left">Wróć</button>
            </div>
          </div>
        </div>
        )}
        { screenLayout === "notImplemented" && (
        <div className="screenLayout">
          <img className="inpostLogo" src="/inpostlogowhite.png"/>
          <div className="header">
            <h2>Błąd</h2>
            <h4>NotImplementedException</h4>
          </div>
          <div className="containerColumn">
            <h5>Ta funkcja nie została zaimplementowana.</h5>
            <div className="btnGroup">
              <button onClick={() => selectLayout("")} className="secondaryBtn left">Wróć</button>
            </div>
          </div>
        </div>
        )}
        { screenLayout === "pickupOpened" && (
        <div className="screenLayout">
          <img className="inpostLogo" src="/inpostlogowhite.png"/>
          <div className="header">
            <h2>Odbierz paczkę</h2>
            <h3>i zamknij skrytkę</h3>
          </div>
          <div className="containerColumn">
            <p>{feedback.msg}</p>
            <div className="btnGroup">
              <button onClick={() => selectLayout("help")} className="secondaryBtn left">Potrzebuję pomocy</button>
            </div>
          </div>
        </div>
        )}
        { screenLayout === "pickupClosed" && (
        <div className="screenLayout">
          <img className="inpostLogo" src="/inpostlogowhite.png"/>
          <div className="header">
            <h2>Szybko przyszło,</h2>
            <h3>szybko poszło.</h3>
          </div>
          <h4>Całość trwała <span className="bigValue">{String(timer.time.toFixed(2)).replace(".", ",")}</span> sek.</h4>
          <p>Nie chcąc marnować papieru, potwierdzenia nie wysłałem ci w ogóle.</p>
          <div className="btnGroup">
            <div/>
            <button onClick={() => selectLayout("")} className="right">Kończymy na dziś</button>
            <button onClick={() => selectLayout("help")} className="right">Mam uwagi <br/> do paczki</button>
            <button onClick={() => startPickup()} className="right">Otwórz <br/> ponownie</button>
          </div>
          <div className="containerCenter">
            <img src="/inpostpaczucha-timer.png" style={{height: "100%", width: "50%"}}/>
          </div>
        </div>
        )}
        { screenLayout === "help" && (
        <div className="screenLayout">
          <img className="inpostLogo" src="/inpostlogowhite.png"/>
          <div className="header">
            <h2>Potrzebujesz pomocy?</h2>
            <h3>No to masz problem!</h3>
          </div>
          <div className="containerColumn">
            <div className="btnGroup">
              <button onClick={() => {selectLayout(prevScreenLayout)}} className="secondaryBtn left">Wróć</button>
            </div>
            <img src="/inpostpaczucha-idioto.png" style={{ position: "absolute", bottom: "8%", right: "0", width: "65%" }}/>
          </div>
        </div>
        )}
        <div className="footer">Paczkomaty.pl</div>
      </div>
    </div>
  );
};

export default PaczkomatControlPanel;
