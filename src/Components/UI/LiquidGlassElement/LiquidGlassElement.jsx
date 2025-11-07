import React from "react";

const LiquidGlassElement = ({children, color = "rgba(64, 64, 64, 0.1)"}) => {
    return (
        <div className="GlassContainer" style={{ "--glass-color": color }}>
        <div className="GlassContent">
            {children}
        </div>
        <div className="GlassMaterial">
            <div className="GlassEdgeReflection"></div>
            <div className="GlassEmbossReflection"></div>
            <div className="GlassRefraction"></div>
            <div className="GlassBlur"></div>
            <div className="BlendLayers"></div>
            <div className="BlendEdge"></div>
            <div className="Highlight"></div>
        </div>
        </div>
    )
}

export default LiquidGlassElement;