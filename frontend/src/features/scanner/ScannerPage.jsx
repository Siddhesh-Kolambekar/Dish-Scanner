import { useContext, useRef, useState } from "react";
import BarcodeScannerComponent from "react-qr-barcode-scanner";
import { useNavigate } from "react-router-dom";
import { FoodContext } from "../../context/food-context";
import { useNotification } from "../../context/notification-context";
import getErrorMessage from "../../lib/get-error-message";
import { scanDishQr } from "./scanner.service";
import "./ScannerPage.css";
import { PATHS } from "../../app/paths";

// The camera reports the same code on every frame, so a token that was
// just submitted is ignored for this long.
const RESCAN_DELAY_MS = 3000;

function ScannerPage() {
  const notify = useNotification();
  const { updateFoodData } = useContext(FoodContext);
  const navigate = useNavigate();
  const [showScanner, setShowScanner] = useState(false);
  const lastScanRef = useRef({ token: null, at: 0 });

  const fetchFoodData = async (qrToken) => {
    const { token, at } = lastScanRef.current;

    if (token === qrToken && Date.now() - at < RESCAN_DELAY_MS) return;

    lastScanRef.current = { token: qrToken, at: Date.now() };

    try {
      updateFoodData(await scanDishQr(qrToken));
      navigate(PATHS.CALORIE);
    } catch (error) {
      notify.error(getErrorMessage(error));
    }
  };

  return (
    <div className="home-container">
      {!showScanner ? (
        <>
          <h1 className="home-title">Welcome to Dish Scanner</h1>
          <img
            src="https://ik.imagekit.io/m9qnay09g/qr-scan.gif"
            alt="Placeholder"
            className="home-image"
          />
          <button
            onClick={() => setShowScanner(true)}
            className="home-button scan-button"
          >
            Start Scanning
          </button>
        </>
      ) : (
        <>
          <h1 className="scanner-title">Scan the Barcode</h1>
          <div className="scanner-container">
            <BarcodeScannerComponent
              width="100%"
              height="100%"
              onUpdate={(err, result) => {
                if (result) fetchFoodData(result.text);
              }}
            />
          </div>
          <button
            onClick={() => setShowScanner(false)}
            className="home-button back-button"
          >
            Back
          </button>
        </>
      )}
    </div>
  );
}

export default ScannerPage;
