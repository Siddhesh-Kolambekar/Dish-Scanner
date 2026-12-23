import { useContext, useState, useRef } from "react";
import BarcodeScannerComponent from "react-qr-barcode-scanner";
import { FoodContext } from "../context/FoodContext.jsx";
import { useNavigate } from "react-router-dom";
import { useNotification } from "../context/NotificationContext.jsx";
import "../styles/Scanner.css"; // Import the styles

const VITE_BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

function Scanner() {
  const notify = useNotification();
  const { updateFoodData } = useContext(FoodContext);
  const navigate = useNavigate();
  const [showScanner, setShowScanner] = useState(false);
    const scanLock = useRef(false);
    const [scannerActive, setScannerActive] = useState(true);
  const authToken = localStorage.getItem("authToken");

  const fetchFoodData = async (qrToken) => {
    try {
      if (qrToken) {
        const foodData = await fetch(`${VITE_BACKEND_URL}/api/dishes/scan`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ token: qrToken }),
        });
        const foodObject = await foodData.json();
        updateFoodData(foodObject);
        navigate("/Calorie");
      }
    } catch (error) {
      notify.error(error?.response?.data?.message || "Something went wrong");
    }
  };

  const handleScan = async (err, result) => {
    if (!result || scanLock.current || !scannerActive) {
      return;
    }

    const qrToken = result.text?.trim();

    if (!qrToken) {
      return;
    }

    // Prevent subsequent camera frames from triggering requests.
    scanLock.current = true;
    setScannerActive(false);

    try {
      const response = await fetchFoodData(qrToken);

      if (!response || !response.ok) {
        throw new Error("Invalid QR code or unable to fetch food data");
      }

      const data = await response.json();

      // Process the successfully validated response.
      // Navigate or update UI here.
      return data;
    } catch (error) {
      notify.error(error.message || "Invalid QR code data");

      // Allow another scanning attempt after failure.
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
