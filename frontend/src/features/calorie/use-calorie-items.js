import { useEffect, useState } from "react";

// Items arrive as an array, or as an object keyed by index.
const toItemArray = (items) => {
  if (Array.isArray(items)) return items;
  if (items && typeof items === "object") return Object.values(items);
  return [];
};

const toNumericItem = (item) => ({
  name: item?.name || "",
  quantity: Number(item?.quantity || 0),
  calories: Number(item?.calories || 0),
});

/**
 * Editable item quantities for a scanned dish, with the running total.
 *
 * @param {{ items?: object[] | Record<string, object> } | null} foodData
 * @returns {{
 *   items: {name: string, quantity: number, calories: number}[],
 *   totalCalories: number,
 *   changeQuantity: (itemName: string, delta: number) => void
 * }}
 */
export default function useCalorieItems(foodData) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (foodData && foodData.items) {
      setItems(toItemArray(foodData.items).map(toNumericItem));
    }
  }, [foodData]);

  const changeQuantity = (itemName, delta) =>
    setItems((current) =>
      current.map((item) =>
        item.name === itemName
          ? { ...item, quantity: Math.max(0, item.quantity + delta) }
          : item,
      ),
    );

  const totalCalories = items.reduce(
    (sum, item) => sum + item.quantity * item.calories,
    0,
  );

  return { items, totalCalories, changeQuantity };
}
