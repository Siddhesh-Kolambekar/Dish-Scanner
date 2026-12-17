import { useState } from "react";
import { Link } from "react-router-dom";

import { useNotification } from "../../context/notification-context";
import getErrorMessage from "../../lib/get-error-message";
import {
  deleteDish,
  fetchDishQr,
  generateDishQr,
  updateDish,
} from "./dish.service";
import DishItemList from "./DishItemList";
import QrCodeView from "./QrCodeView";
import ShareDishPanel from "./ShareDishPanel";
import "./DishCard.css";
import { editDishPath } from "../../app/paths";

/**
 * A dish with its items, QR code, sharing and edit/delete controls.
 *
 * @param {{
 *   dish: object,
 *   notifyChanges: (dishId: string) => void,
 *   canShare?: boolean,
 *   isEditDeleteVisible?: boolean,
 *   isShareUnshareVisible?: boolean,
 * }} props
 */
function DishCard({
  dish,
  notifyChanges,
  canShare = true,
  isEditDeleteVisible = true,
  isShareUnshareVisible = true,
}) {
  const notify = useNotification();
  const [qrCodeVisible, setQrCodeVisible] = useState(false);
  const [qrToken, setQrToken] = useState(null);

  // Run an API call, then refresh the list and show its message.
  const runAction = async (request, fallbackMessage) => {
    try {
      const data = await request();

      notifyChanges(dish.id);
      notify.success(data?.message || fallbackMessage);
    } catch (error) {
      notify.error(getErrorMessage(error));
    }
  };

  const showQrCode = async (shouldGenerate) => {
    try {
      const data = shouldGenerate
        ? await generateDishQr(dish.id)
        : await fetchDishQr(dish.id);

      setQrToken(data?.token);
      notify.success(
        data?.message ||
          (shouldGenerate
            ? "QR code generated successfully"
            : "QR code fetched successfully"),
      );
    } catch (error) {
      notify.error(getErrorMessage(error));
    }

    setQrCodeVisible(true);
  };

  return (
    <div className="qr-card-wrapper">
      <div className="flex justify-between items-center">
        <h2 className="qr-card-title">{dish.dishName}</h2>
        <button
          className="mb-4"
          onClick={() =>
            runAction(
              () => updateDish(dish.id, { isPublic: !dish.isPublic }),
              "Dish visibility updated",
            )
          }
        >
          {dish.isPublic ? "Make Private" : "Make Public"}
        </button>
      </div>
      <DishItemList items={dish.items} />
      {qrCodeVisible ? (
        <QrCodeView
          dishId={dish.id}
          token={qrToken}
          onClose={() => setQrCodeVisible(false)}
        />
      ) : (
        <div>
          <div className="edit-delete-div">
            <button
              className="qr-btn qr-btn-generate"
              onClick={() => showQrCode(false)}
            >
              View QR Code
            </button>
            <button
              className="qr-btn qr-btn-generate"
              onClick={() => showQrCode(true)}
            >
              Generate QR Code
            </button>
          </div>
          {isShareUnshareVisible && (
            <ShareDishPanel
              dish={dish}
              canShare={canShare}
              onChange={notifyChanges}
            />
          )}
          {isEditDeleteVisible && (
            <div className="edit-delete-div">
              <Link to={editDishPath(dish.id)} className="qr-edit-link-wrapper">
                <button className="editbtn">Edit</button>
              </Link>
              <button
                className="deletebtn"
                onClick={() =>
                  runAction(() => deleteDish(dish.id), "Dish deleted")
                }
              >
                Delete
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DishCard;
