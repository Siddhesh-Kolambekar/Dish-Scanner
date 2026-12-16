/* eslint-disable react/prop-types */
import { useState } from "react";
import QRCode from "react-qr-code";
import { Link } from "react-router-dom";
import axios from "axios";
import { useNotification } from "../Context/NotificationContext";
import "../styles/QRCard.css";

const VITE_BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

function QRCodeCard({ dish, dishName, notifyChanges }) {
  const notify = useNotification();
  const authToken = localStorage.getItem("authToken");
  const [qrCodeVisible, setQrCodeVisible] = useState(false);
  const [qrToken, setQrToken] = useState(null);

  const handleQRCode = async (shouldGenerateQR = false) => {
    if (shouldGenerateQR === true) {
      try {
        const response = await axios.post(
          `${VITE_BACKEND_URL}/api/dishes/${dish.id}/qr`,
          {},
          {
            headers: {
              Authorization: `Bearer ${authToken}`,
            },
          },
        );
        setQrToken(response?.data?.token);
        notify.success(
          response?.data?.message || "QR code generated successfully",
        );
      } catch (error) {
        notify.error(error?.response?.data?.message || "Something went wrong");
      }
    } else {
      try {
        const response = await axios.get(
          `${VITE_BACKEND_URL}/api/dishes/${dish.id}/qr`,
          {
            headers: {
              Authorization: `Bearer ${authToken}`,
            },
          },
        );
        setQrToken(response?.data?.token);
        notify.success(
          response?.data?.message || "QR code fetched successfully",
        );
      } catch (error) {
        notify.error(error?.response?.data?.message || "Something went wrong");
      }
    }
    setQrCodeVisible(true);
  };

  const closeQRCode = () => {
    setQrCodeVisible(false);
  };

  const itemsList = Array.isArray(dish?.items)
    ? dish.items
    : dish?.items && typeof dish.items === "object"
      ? Object.values(dish.items)
      : [];

  const downloadQRCode = () => {
    const svg = document.getElementById(`qrCode-${dish.id}`);
    const serializer = new XMLSerializer();
    const svgBlob = new Blob([serializer.serializeToString(svg)], {
      type: "image/svg+xml",
    });
    const url = URL.createObjectURL(svgBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${dish.id}-qr-code.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const deleteDish = async () => {
    try {
      const response = await axios.delete(
        `${VITE_BACKEND_URL}/api/dishes/${dish.id}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        },
      );
      notifyChanges(dish.id); // Callback to notify parent about deletion
      notify.success(response?.data?.message || "Dish deleted");
    } catch (error) {
      notify.error(error?.response?.data?.message || "Something went wrong");
    }
  };

  const handleVisibility = async () => {
    try {
      const response = await axios.put(`${VITE_BACKEND_URL}/api/dishes/${dish.id}`, {isPublic: !dish.isPublic}, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      notifyChanges(dish.id);
      notify.success(response?.data?.message || "Dish visibility updated");
    } catch (error) {
      notify.error(error?.response?.data?.message || "Something went wrong");
    }
  }

  return (
    <div className="qr-card-wrapper">
      <div className="flex justify-between items-center">
        <h2 className="qr-card-title">{dishName}</h2>
        <button className="mb-4" onClick={handleVisibility}>
          {dish.isPublic ? "Make Private" : "Make Public"}
        </button>
      </div>
      <ul className="qr-item-list">
        {itemsList.map((item, index) => (
          <li className="qr-item" key={index}>
            <span>{item?.name}</span>
            <span>
              Qty: {item?.quantity}, Cal: {item?.calories}
            </span>
          </li>
        ))}
      </ul>
      {!qrCodeVisible ? (
        <div>
          <div className="edit-delete-div">
            <button
              className="qr-btn qr-btn-generate"
              onClick={() => handleQRCode(false)}
            >
              View QR Code
            </button>
            <button
              className="qr-btn qr-btn-generate"
              onClick={() => handleQRCode(true)}
            >
              Generate QR Code
            </button>
          </div>
          <div className="edit-delete-div">
            <Link to={`/edit/${dish.id}`} className="qr-edit-link-wrapper">
              <button className="editbtn">Edit</button>
            </Link>
            <button className="deletebtn" onClick={deleteDish}>
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div className="qr-code-container">
          <QRCode id={dish.id} value={qrToken} size={120} />
          <div className="QR-Button-bottom-div">
            <button className="qr-btn qr-btn-download" onClick={downloadQRCode}>
              Download QR
            </button>
            <button className="qr-btn qr-btn-close" onClick={closeQRCode}>
              Close QR
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default QRCodeCard;
