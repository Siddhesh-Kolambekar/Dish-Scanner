import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { useNotification } from "../../context/notification-context";
import getErrorMessage from "../../lib/get-error-message";
import { fetchDish, updateDish } from "./dish.service";
import { EMPTY_DISH } from "./dish-defaults";
import DishForm from "./DishForm";
import { PATHS } from "../../app/paths";

function EditDishPage() {
  const notify = useNotification();
  const navigate = useNavigate();
  const { id } = useParams();
  const [initialValues, setInitialValues] = useState(null);

  useEffect(() => {
    const loadDish = async () => {
      try {
        const { dishName, items } = await fetchDish(id);

        setInitialValues({ dishName, items });
      } catch (error) {
        notify.error(getErrorMessage(error));
      }
    };

    loadDish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSubmit = async ({ dishName, items }) => {
    try {
      const data = await updateDish(id, { dishName, items });

      navigate(PATHS.ALL_DISHES);
      notify.success(data?.message || "Dish updated");
    } catch (error) {
      notify.error(getErrorMessage(error));
    }
  };

  return (
    <DishForm
      // Remount once the dish has loaded so the form picks up its values.
      key={initialValues ? "loaded" : "loading"}
      heading="✏️ Edit Dish"
      submitLabel="✅ Update"
      initialValues={initialValues ?? EMPTY_DISH}
      onSubmit={handleSubmit}
      onBack={() => navigate(PATHS.ALL_DISHES)}
    />
  );
}

export default EditDishPage;
