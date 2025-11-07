import React, { useState } from "react";
import Button from "../Button/Button";
import "./InputField.css";
import LiquidGlassElement from "../LiquidGlassElement/LiquidGlassElement";

const InputField = ({ value, onChange, showCopy = false }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  return (
    <div className="inputField">
        <LiquidGlassElement color="rgba(0, 0, 0, 0.25)">
            <div className="inputFieldContent">
                <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="inputFieldInput"
                />
            </div>
        </LiquidGlassElement>
        {showCopy && (
            <Button
            text={copied ? "Copied!" : "Copy"}
            icon={copied ? "check" : "content_copy"}
            tooltip={copied ? "Copied to clipboard" : "Copy to clipboard"}
            onClick={handleCopy}
            />
        )}
    </div>
  );
};

export default InputField;
