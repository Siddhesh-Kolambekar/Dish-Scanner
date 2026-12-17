import { useLocation, useNavigate } from "react-router-dom";

import { useNotification } from "../../context/notification-context";
import getErrorMessage from "../../lib/get-error-message";
import { createDish, generateDishQr } from "./dish.service";
import DishForm from "./DishForm";
import { PATHS } from "../../app/paths";

function AddDishPage() {
  const notify = useNotification();
  const navigate = useNavigate();
  const location = useLocation();
  const isPublic = location.state?.isPublic ?? false;

  const goToDishes = () => navigate(PATHS.ALL_DISHES, { state: { isPublic } });

  const handleSubmit = async ({ dishName, items }) => {
    let created;

    try {
      created = await createDish({ dishName, items, isPublic });
    } catch (error) {
      notify.error(getErrorMessage(error));
      return;
    }

    // The QR code is generated before leaving the page so a failure is
    // reported here instead of after the navigation.
    let qrGenerated = true;

    try {
      await generateDishQr(created.dish.id);
    } catch {
      qrGenerated = false;
    }

    goToDishes();

    if (qrGenerated) {
      notify.success(created.message || "Dish added");
    } else {
      notify.warning(
        "Dish added, but its QR code could not be generated. Use Generate QR Code on the dish card.",
      );
    }
  };

  return (
    <DishForm
      heading="🍽️ Add a New Dish"
      submitLabel="✅ Submit"
      onSubmit={handleSubmit}
      onBack={goToDishes}
    />
  );
}

export default AddDishPage;
