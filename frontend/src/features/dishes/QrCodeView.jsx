import { useRef } from "react";
import QRCode from "react-qr-code";

/**
 * Shows a dish's QR code with download and close buttons.
 *
 * @param {{ dishId: string, token: string, onClose: () => void }} props
 */
function QrCodeView({ dishId, token, onClose }) {
  const svgRef = useRef(null);

  const downloadQrCode = () => {
    const svgBlob = new Blob(
      [new XMLSerializer().serializeToString(svgRef.current)],
      { type: "image/svg+xml" },
    );
    const url = URL.createObjectURL(svgBlob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${dishId}-qr-code.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="qr-code-container">
      <QRCode ref={svgRef} id={`qrCode-${dishId}`} value={token} size={120} />
      <div className="QR-Button-bottom-div">
        <button className="qr-btn qr-btn-download" onClick={downloadQrCode}>
          Download QR
        </button>
        <button className="qr-btn qr-btn-close" onClick={onClose}>
          Close QR
        </button>
      </div>
    </div>
  );
}

export default QrCodeView;
