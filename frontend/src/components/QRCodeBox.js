import React from "react";
import { QRCodeSVG } from "qrcode.react";

// Draws a QR code (white background so phone cameras can read it, even in dark mode).
function QRCodeBox({ value, size = 260, caption }) {
  if (!value) return null;
  return (
    <figure className="sa-qr">
      <div className="sa-qr-frame">
        <QRCodeSVG value={value} size={size} level="M" includeMargin={false} bgColor="#ffffff" fgColor="#000000" />
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export default QRCodeBox;
