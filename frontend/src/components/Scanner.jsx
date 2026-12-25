import { useState, useRef, useContext } from "react";
import BarcodeScannerComponent from "react-qr-barcode-scanner";
import { FoodContext } from "../context/FoodContext";
import { useNavigate } from "react-router-dom";
import { useNotification } from "../context/NotificationContext";
import "../styles/Scanner.css";

const VITE_BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

function Scanner() {
  const notify = useNotification();
  const { updateFoodData } = useContext(FoodContext);
  const navigate = useNavigate();

  const [showScanner, setShowScanner] = useState(false);
  const [scannerActive, setScannerActive] = useState(true);

  const scanLock = useRef(false);

  const fetchFoodData = async (qrToken) => {
    const authToken = localStorage.getItem("authToken");

    const headers = {
      "Content-Type": "application/json",
    };

    // Authentication is optional.
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }

    const response = await fetch(`${VITE_BACKEND_URL}/api/dishes/scan`, {
      method: "POST",
      headers,
      body: JSON.stringify({ token: qrToken }),
    });

    const foodObject = await response.json();

    if (!response.ok) {
      throw new Error(foodObject.message || "Invalid or unavailable QR code");
    }

    return foodObject;
  };

  const handleScan = async (err, result) => {
    if (!result || scanLock.current || !scannerActive) {
      return;
    }

    const qrToken = result.text?.trim();

    if (!qrToken) return;

    scanLock.current = true;
    setScannerActive(false);

    try {
      const foodObject = await fetchFoodData(qrToken);

      updateFoodData(foodObject);
      navigate("/Calorie");
    } catch (error) {
      notify.error(error.message || "Something went wrong");

      scanLock.current = false;
      setScannerActive(true);
    }
  };

  const restartScanner = () => {
    scanLock.current = false;
    setScannerActive(true);
  };

  return (
    <div className="home-container">
      {!showScanner ? (
        <>
          <h1 className="home-title">Welcome to Dish Scanner</h1>

          <img
            src="https://ik.imagekit.io/m9qnay09g/qr-scan.gif"
            alt="QR Scanner"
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
            {scannerActive && (
              <BarcodeScannerComponent
                width="100%"
                height="100%"
                onUpdate={handleScan}
              />
            )}

            {!scannerActive && (
              <button onClick={restartScanner}>Scan Again</button>
            )}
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

export default Scanner;
