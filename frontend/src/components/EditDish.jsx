import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { MoveLeft } from "lucide-react";
import axios from "axios";
import { useNotification } from "../context/NotificationContext";

const VITE_BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

function EditDish() {
  const notify = useNotification();
  const authToken = localStorage.getItem("authToken");
  const { id } = useParams();
  const navigate = useNavigate();
  const [dishName, setDishName] = useState("");
  const [items, setItems] = useState([
    { name: "", quantity: 0, calories: 0 },
  ]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchDishData = async () => {
      try {
        const response = await axios.get(`${VITE_BACKEND_URL}/api/dishes/${id}`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });
        const data = response.data;

        if (data.isOwner !== true) {
          notify.error("Only the dish owner can edit this dish");
          navigate("/all-dishes", { replace: true });
          return;
        }

        setIsOwner(true);
        setDishName(data.dishName || "");
        setItems(Array.isArray(data.items) ? data.items : []);
      } catch (error) {
        notify.error(error?.response?.data?.message || "Something went wrong");
        navigate("/all-dishes", { replace: true });
      } finally {
        setIsLoading(false);
      }
    }

    fetchDishData();
  }, [id, authToken, navigate, notify]);

  const handleSubmit = async(e) => {
    e.preventDefault();
    if (!isOwner) {
      notify.error("Only the dish owner can edit this dish");
      return;
    }

    setIsSaving(true);
    try {
      const updatedDish = { dishName, items };
      const response = await axios.put(`${VITE_BACKEND_URL}/api/dishes/${id}`, updatedDish, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
      });
      navigate("/all-dishes");
      notify.success(response?.data?.message || "Dish updated");
    } catch (error) {
      notify.error(error?.response?.data?.message || "Something went wrong");
    } finally {
      setIsSaving(false);
    }
  };

  const handleItemChange = (index, e) => {
    setItems((currentItems) =>
      currentItems.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [e.target.name]:
                e.target.name !== "name"
                  ? Number(e.target.value)
                  : e.target.value,
            }
          : item,
      ),
    );
  };

  const addItem = () => {
    setItems([...items, { name: "", quantity: 0, calories: 0 }]);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-gray-600">Loading dish...</p>
      </div>
    );
  }

  if (!isOwner) return null;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-2xl bg-white shadow-lg rounded-lg p-6">
        <button
          onClick={() => navigate("/all-dishes")}
          className="text-gray-500 hover:text-gray-700 flex items-center mb-4"
        >
          <MoveLeft className="w-6 h-6 mr-2" /> Back
        </button>

        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
          ✏️ Edit Dish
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
            disabled={isSaving}
            className="w-full bg-green-500 text-white font-semibold py-2 px-5 rounded-lg shadow-md hover:bg-green-600 transition duration-300 disabled:opacity-60"
          >
            {isSaving ? "Updating..." : "✅ Update"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default EditDish;
