import LiquidGlassElement from "../LiquidGlassElement/LiquidGlassElement"
import Portal from "../Portal/Portal"
import "./ContextMenu.css";

const ContextMenu = ({children, pos, on}) => {
    return (
        <>
            {/* { on && ( */}
                <Portal>
  <div
    className={`contextMenu ${on ? "show" : ""}`}
    style={{ position: "fixed", top: pos?.y, left: pos?.x, zIndex: "9999" }}
  >
    <LiquidGlassElement color="rgba(31, 39, 65, 0.25)">
      <div className="contextMenuButtons" style={{ padding: "0.5rem", display: "flex", gap: "0.5rem" }}>
        {children}
      </div>
    </LiquidGlassElement>
  </div>
</Portal>

            {/* )} */}
        </>
    )
}
export default ContextMenu;