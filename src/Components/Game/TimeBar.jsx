import { useTimerContext } from "../Providers/GameProvider"

const TimeBar = () => {
    const { time, limitTime } = useTimerContext();

    const minutes = Math.floor(time / 60);
    const seconds = time.toFixed(0) - (60 * minutes);

    return (
        <div>
            <div style={{width: "20rem", height: "1rem", background: "#525252ff", borderRadius: "1rem", overflow: "hidden"}}>
                <div style={{ height: "100%", width: `${time / limitTime * 100}%`, borderRadius: "1rem", background: time > 30 ? "#559e55ff" : "#ca3737ff"}}></div>
            </div>
            <span>{minutes}:{String(seconds).length === 1 ? "0" : ""}{seconds}</span>
        </div>
    )
}

export default TimeBar;