import { useState } from "react";
import { MoveLeft } from "lucide-react";

import TextInput from "../../components/ui/TextInput";
import { EMPTY_DISH, EMPTY_ITEM } from "./dish-defaults";

/**
 * Form for creating or editing a dish. Initial values are only read on
 * mount, so remount it (via `key`) to load different values.
 *
 * @param {{
 *   heading: string,
 *   submitLabel: string,
 *   initialValues?: { dishName: string, items: object[] },
 *   onSubmit: (dish: { dishName: string, items: object[] }) => void,
 *   onBack: () => void,
 * }} props
 */
function DishForm({
  heading,
  submitLabel,
  initialValues = EMPTY_DISH,
  onSubmit,
  onBack,
}) {
  const [dishName, setDishName] = useState(initialValues.dishName);
  const [items, setItems] = useState(initialValues.items);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ dishName, items });
  };

  const handleItemChange = (index, e) => {
    const { name, value } = e.target;

    setItems(
      items.map((item, i) =>
        i === index
          ? { ...item, [name]: name === "calories" ? Number(value) : value }
          : item,
      ),
    );
  };

  const addItem = () => setItems([...items, EMPTY_ITEM]);

  const renderItemInput = (item, index, { name, type, placeholder }) => (
    <TextInput
      type={type}
      name={name}
      className="w-1/3"
      placeholder={placeholder}
      value={item[name]}
      onChange={(e) => handleItemChange(index, e)}
      required
    />
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-2xl bg-white shadow-lg rounded-lg p-6">
        <button
          onClick={onBack}
          className="text-gray-500 hover:text-gray-700 flex items-center mb-4"
        >
          <MoveLeft className="w-6 h-6 mr-2" /> Back
        </button>

        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
          {heading}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <TextInput
            type="text"
            placeholder="Dish Name"
            value={dishName}
            onChange={(e) => setDishName(e.target.value)}
            required
          />

          <div className="space-y-4">
            {items.map((item, index) => (
              <div key={index} className="flex space-x-3">
                {renderItemInput(item, index, {
                  name: "name",
                  type: "text",
                  placeholder: "Item Name",
                })}
                {renderItemInput(item, index, {
                  name: "quantity",
                  type: "number",
                  placeholder: "Quantity",
                })}
                {renderItemInput(item, index, {
                  name: "calories",
                  type: "number",
                  placeholder: "Calories",
                })}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="w-full bg-blue-500 text-white font-semibold py-2 px-5 rounded-lg shadow-md hover:bg-blue-600 transition duration-300"
            onClick={addItem}
          >
            ➕ Add Item
          </button>

          <button
            type="submit"
            className="w-full bg-green-500 text-white font-semibold py-2 px-5 rounded-lg shadow-md hover:bg-green-600 transition duration-300"
          >
            {submitLabel}
          </button>
        </form>
      </div>
    </div>
  );
}

export default DishForm;
