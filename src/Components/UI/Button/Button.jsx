import React from "react";
import "./Button.css"

const Button = ({text, icon, tooltip, onClick}) => {
    return (
        <div className="GlassContainer button"
            onClick={onClick}
        >
        { tooltip &&
            <span className="buttonTooltip">
                {tooltip}
            </span>
        } 
        <div className="GlassContent buttonContent">
            { icon &&
                <span className="material-symbols-outlined">
                    {icon}
                </span>
            }
            { text &&
                <span>
                    {text}
                </span>
            }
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

export default Button;