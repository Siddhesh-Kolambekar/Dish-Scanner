/* eslint-disable react/prop-types */
import { useRef, useState } from "react";
import MultiSelectDropdown from "./MultiSelectDropdown";
import QRCode from "react-qr-code";
import { Link } from "react-router-dom";
import axios from "axios";
import { useNotification } from "../context/NotificationContext";
import "../styles/QRCard.css";

const VITE_BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

function QRCodeCard({
  dish,
  dishName,
  notifyChanges,
  canShare = true,
  isGenerateQrVisible = true,
  isEditDeleteVisible = true,
  isShareUnshareVisible = true,
  isPublic = false,
}) {
  const notify = useNotification();
  const authToken = localStorage.getItem("authToken");
  const [qrCodeVisible, setQrCodeVisible] = useState(false);
  const [qrToken, setQrToken] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  // `sharedWith` is either user objects ({ id, name, email }) as returned by
  // /shared-by-me, or plain user ids. Normalise to ids and keep any user
  // objects so the dropdown can show names for already-shared users.
  const initialShared = Array.isArray(dish?.sharedWith) ? dish.sharedWith : [];
  const [sharedWith, setSharedWith] = useState(
    initialShared.map((u) => (typeof u === "object" ? u.id : u)),
  );
  const sharedUserOptions = initialShared
    .filter((u) => typeof u === "object")
    .map((u) => ({
      value: u.id,
      label: u.name || u.email,
      sublabel: u.name ? u.email : undefined,
    }));
  const [isSharing, setIsSharing] = useState(false);

  // Server-side user search (by email or username). Stale responses are
  // ignored so a slow earlier request can't overwrite a newer one.
  const searchSeq = useRef(0);
  const searchUsers = async (q) => {
    const seq = ++searchSeq.current;
    if (!q) {
      setUsers([]);
      setUsersLoading(false);
      return;
    }
    setUsersLoading(true);
    try {
      const response = await axios.get(
        `${VITE_BACKEND_URL}/api/users/search?q=${encodeURIComponent(q)}`,
        { headers: { Authorization: `Bearer ${authToken}` } },
      );
      if (seq !== searchSeq.current) return;
      const list = Array.isArray(response?.data)
        ? response.data
        : response?.data?.users || [];
      setUsers(list);
    } catch (error) {
      if (seq !== searchSeq.current) return;
      setUsers([]);
      notify.error(error?.response?.data?.message || "Could not search users");
    } finally {
      if (seq === searchSeq.current) setUsersLoading(false);
    }
  };

  const userOptions = users.map((u) => ({
    value: u.id ?? u._id,
    label: u.name || u.email,
    sublabel: u.name ? u.email : undefined,
  }));

  const handleShareUnshare = async (isSharing = true) => {
    if (isSharing) {
      setIsSharing(true);
      try {
        const response = await axios.post(
          `${VITE_BACKEND_URL}/api/dishes/${dish.id}/share`,
          { userIds: sharedWith },
          { headers: { Authorization: `Bearer ${authToken}` } },
        );
        notifyChanges(dish.id);
        notify.success(response?.data?.message || "Sharing updated");
      } catch (error) {
        notify.error(error?.response?.data?.message || "Something went wrong");
      } finally {
        setIsSharing(false);
      }
    } else {
      setIsSharing(true);
      try {
        const response = await axios.delete(
          `${VITE_BACKEND_URL}/api/dishes/${dish.id}/share`,
          {
            data: {
              userIds: sharedWith,
            },
            headers: {
              Authorization: `Bearer ${authToken}`,
            },
          },
        );
        notifyChanges(dish.id);
        notify.success(response?.data?.message || "Unsharing updated");
      } catch (error) {
        notify.error(error?.response?.data?.message || "Something went wrong");
      } finally {
        setIsSharing(false);
      }
    }
  };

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
        setQrCodeVisible(true);
      } catch (error) {
        notify.error(error?.response?.data?.message || "Something went wrong");
      }
    } else {
      try {
        const response = await axios.get(
          `${VITE_BACKEND_URL}/api/dishes/${dish.id}/qr`,
          !isPublic && {
            headers: {
              Authorization: `Bearer ${authToken}`,
            },
          },
        );
        setQrToken(response?.data?.token);
        notify.success(
          response?.data?.message || "QR code fetched successfully",
        );
        setQrCodeVisible(true);
      } catch (error) {
        notify.error(error?.response?.data?.message || "Something went wrong");
      }
    }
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
    const svg = document.getElementById(dish.id);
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
      const response = await axios.put(
        `${VITE_BACKEND_URL}/api/dishes/${dish.id}`,
        { isPublic: !dish.isPublic },
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        },
      );
      notifyChanges(dish.id);
      notify.success(response?.data?.message || "Dish visibility updated");
    } catch (error) {
      notify.error(error?.response?.data?.message || "Something went wrong");
    }
  };

  return (
    <div className="qr-card-wrapper">
      <div className="flex justify-between items-center">
        <h2 className="qr-card-title">{dishName}</h2>
        {isEditDeleteVisible && (
          <button className="mb-4" onClick={handleVisibility}>
            {dish.isPublic ? "Make Private" : "Make Public"}
          </button>
        )}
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
            {isGenerateQrVisible && (
              <button
                className="qr-btn qr-btn-generate"
                onClick={() => handleQRCode(true)}
              >
                Generate QR Code
              </button>
            )}
          </div>
          {isShareUnshareVisible &&
            (canShare ? (
              <div className="my-2">
                <MultiSelectDropdown
                  options={userOptions}
                  knownOptions={sharedUserOptions}
                  value={sharedWith}
                  onChange={setSharedWith}
                  onSearch={searchUsers}
                  hint="Type an email or username to search"
                  loading={usersLoading}
                  placeholder="Share with users..."
                  searchPlaceholder="Search users..."
                  emptyText="No users found"
                />
                <button
                  className="qr-btn qr-btn-generate disabled:opacity-60"
                  onClick={handleShareUnshare}
                  disabled={isSharing}
                >
                  {isSharing ? "Sharing..." : "Share"}
                </button>
              </div>
            ) : (
              <div className="my-2">
                <MultiSelectDropdown
                  options={userOptions}
                  knownOptions={sharedUserOptions}
                  value={sharedWith}
                  onChange={setSharedWith}
                  onSearch={searchUsers}
                  hint="Type an email or username to search"
                  loading={usersLoading}
                  placeholder="Unshare with users..."
                  searchPlaceholder="Search users..."
                  emptyText="No users found"
                />
                <button
                  className="qr-btn qr-btn-generate disabled:opacity-60"
                  onClick={() => handleShareUnshare(false)}
                  disabled={isSharing}
                >
                  {isSharing ? "Unsharing..." : "Unshare"}
                </button>
              </div>
            ))}
          {isEditDeleteVisible && (
            <div className="edit-delete-div">
              <Link to={`/edit/${dish.id}`} className="qr-edit-link-wrapper">
                <button className="editbtn">Edit</button>
              </Link>
              <button className="deletebtn" onClick={deleteDish}>
                Delete
              </button>
            </div>
          )}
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
