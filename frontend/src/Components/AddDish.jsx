import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLocation } from "react-router-dom";
import { MoveLeft } from "lucide-react";
import axios from "axios";
import { useNotification } from "../context/NotificationContext.jsx";

const VITE_BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

function AddDish() {
  const notify = useNotification();
  const authToken = localStorage.getItem("authToken");
  const [dishName, setDishName] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const isPublic = location.state?.isPublic ?? false;
  const [items, setItems] = useState([{ name: "", quantity: "", calories: 0 }]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const newDish = { dishName, items, isPublic };
      const response = await axios.post(
        `${VITE_BACKEND_URL}/api/dishes`,
        newDish,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
        },
      );

      await axios.post(
        `${VITE_BACKEND_URL}/api/dishes/${response.data.dish.id}/qr`,
        {},
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        },
      );

      navigate("/all-dishes", {
        state: {
          isPublic,
        },
      });

      notify.success(response?.data?.message || "Dish added");
    } catch (error) {
      notify.error(error?.response?.data?.message || "Something went wrong");
    }
  };

  const handleItemChange = (index, e) => {
    const updatedItems = [...items];
    updatedItems[index][e.target.name] =
      e.target.name === "calories" ? Number(e.target.value) : e.target.value;
    setItems(updatedItems);
  };

  const addItem = () => {
    setItems([...items, { name: "", quantity: "", calories: 0 }]);
  };

  return (
    <div className=" min-h-screen flex flex-col items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-2xl bg-white shadow-lg rounded-lg p-6">
        <button
          onClick={() =>
            navigate("/all-dishes", {
              state: {
                isPublic,
              },
            })
          }
          className="text-gray-500 hover:text-gray-700 flex items-center mb-4"
        >
          <MoveLeft className="w-6 h-6 mr-2" /> Back
        </button>

        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
          🍽️ Add a New Dish
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400"
            placeholder="Dish Name"
            value={dishName}
            onChange={(e) => setDishName(e.target.value)}
            required
          />

          <div className="space-y-4">
            {items.map((item, index) => (
              <div key={index} className="flex space-x-3">
                <input
                  type="text"
                  name="name"
                  className="w-1/3 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400"
                  placeholder="Item Name"
                  value={item.name}
                  onChange={(e) => handleItemChange(index, e)}
                  required
                />
                <input
                  type="number"
                  name="quantity"
                  className="w-1/3 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400"
                  placeholder="Quantity"
                  value={item.quantity}
                  onChange={(e) => handleItemChange(index, e)}
                  required
                />
                <input
                  type="number"
                  name="calories"
                  className="w-1/3 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400"
                  placeholder="Calories"
                  value={item.calories}
                  onChange={(e) => handleItemChange(index, e)}
                  required
                />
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
            ✅ Submit
          </button>
        </form>
      </div>
    </div>
  );
}

export default AddDish;
