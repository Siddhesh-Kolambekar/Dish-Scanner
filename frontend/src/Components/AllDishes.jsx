import { useState, useEffect, useCallback } from "react";
import QRCodeCard from "./QRCodeCard.jsx";
import { useNavigate } from "react-router-dom";
import { useLocation } from "react-router-dom";
import axios from "axios";
import { useNotification } from "../context/NotificationContext.jsx";
import { ChevronDown, ChevronUp } from "lucide-react";
// import { AdminLoginContext } from "../context/AdminLoginContext.jsx";

const VITE_BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

function AllDishes() {
  const notify = useNotification();
  const authToken = localStorage.getItem("authToken");
  const location = useLocation();
  // const { AdminLogin, AdminLoginUpdater } = useContext(AdminLoginContext);
  const [activeLink, setActiveLink] = useState(
    location.state?.isPublic === undefined
      ? "Public"
      : location.state.isPublic
        ? "Public"
        : "Private",
  );
  const [isOpen, setIsOpen] = useState(false);
  const [publicMenuData, setPublicMenuData] = useState([]);
  const [privateMenuData, setPrivateMenuData] = useState([]);
  const [sharedByMeMenuData, setSharedByMeMenuData] = useState([]);
  const [sharedByOthersMenuData, setSharedByOthersMenuData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const fetchMenuData = useCallback(
    async (menuType = "Public") => {
      try {
        setIsLoading(true);
        const config = {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        };

        const formatDishes = (dishes) =>
          Array.isArray(dishes) ? dishes.map((dish) => ({ ...dish })) : [];

        if (menuType === "Public") {
          // Fetch public dishes
          const publicResponse = await axios.get(
            `${VITE_BACKEND_URL}/api/dishes/public`,
          );
          setPublicMenuData(formatDishes(publicResponse.data));
        } else if (menuType === "Private" && authToken) {
          // Fetch private dishes
          const privateResponse = await axios.get(
            `${VITE_BACKEND_URL}/api/dishes/private`,
            config,
          );
          setPrivateMenuData(formatDishes(privateResponse.data));
        } else if (menuType === "Shared" && authToken) {
          // Fetch shared dishes
          const sharedByMeResponse = await axios.get(
            `${VITE_BACKEND_URL}/api/dishes/shared-by-me`,
            config,
          );
          setSharedByMeMenuData(formatDishes(sharedByMeResponse.data));

          const sharedByOthersResponse = await axios.get(
            `${VITE_BACKEND_URL}/api/dishes/shared`,
            config,
          );
          setSharedByOthersMenuData(formatDishes(sharedByOthersResponse.data));
        }
      } catch (error) {
        notify.error(error?.response?.data?.message || "Something went wrong");
      } finally {
        setIsLoading(false);
      }
    },
    [authToken, notify],
  );

  const handleNotifications = async () => {
    await fetchMenuData(activeLink); // Refresh the menu data after deletion
    // setPublicMenuData(publicMenuData.filter((dish) => dish.id !== id)); // Update the state to remove the dish
  };

  const handleLinkClick = (link) => {
    setActiveLink(link);
    setIsOpen(false);
  };

  useEffect(() => {
    fetchMenuData(activeLink);
  }, [fetchMenuData, activeLink]);

  return (
    <>
      <div className="flex flex-col justify-between px-6 py-4 bg-blue-100 shadow-md rounded-lg md:flex-row md:items-center">
        {/* Desktop Navigation */}
        <div className="hidden md:flex md:items-center md:space-x-8">
          <button
            onClick={() => setActiveLink("Public")}
            className="text-gray-600 hover:text-gray-900 transition-colors duration-200 text-sm font-medium"
          >
            PUBLIC
          </button>

          <button
            onClick={() => setActiveLink("Private")}
            className="text-gray-600 hover:text-gray-900 transition-colors duration-200 text-sm font-medium"
          >
            PRIVATE
          </button>

          <button
            onClick={() => setActiveLink("Shared")}
            className="text-gray-600 hover:text-gray-900 transition-colors duration-200 text-sm font-medium"
          >
            SHARED
          </button>
        </div>

        {/* Mobile Dropdown Button */}
        <div className="md:hidden">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-blue-200 transition-colors"
            aria-expanded={isOpen}
            aria-label="Toggle dish category menu"
          >
            <span>{activeLink.toUpperCase()}</span>

            {isOpen ? (
              <ChevronUp className="h-5 w-5" />
            ) : (
              <ChevronDown className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        <div
          className={`${isOpen ? "block" : "hidden"} md:hidden mt-3 border-t border-blue-200 pt-2`}
        >
          {["Public", "Private", "Shared"].map((link) => (
            <button
              key={link}
              onClick={() => handleLinkClick(link)}
              className={`block w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors duration-200 ${
                activeLink === link
                  ? "bg-blue-200 text-blue-900"
                  : "text-gray-600 hover:bg-blue-200 hover:text-gray-900"
              }`}
            >
              {link.toUpperCase()}
            </button>
          ))}
        </div>
        {activeLink !== "Shared" && (
          <button
            className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold px-5 rounded-lg shadow-lg hover:shadow-xl transition duration-300"
            onClick={() => {
              authToken
                ? navigate("/add-dish", {
                    state: { isPublic: activeLink === "Public" ? true : false },
                  })
                : navigate("/Login");
            }}
          >
            ➕ Add {activeLink} Dish
          </button>
        )}
        {/* <button
          className="bg-gradient-to-r from-red-500 to-pink-600 text-white font-semibold py-2 px-5 rounded-lg shadow-lg hover:shadow-xl transition duration-300"
          onClick={() => AdminLoginUpdater()}
        >
          {AdminLogin ? "🚪 Logout" : "🔑 Login"}
        </button> */}
      </div>

      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {isLoading ? (
          <div className="col-span-full w-full flex justify-center items-center py-12">
            <img
              className="w-64 h-64 animate-pulse"
              src="https://ik.imagekit.io/m9qnay09g/Animation%20-%201737285406045.gif?updatedAt=1737286046150"
              alt="Loading"
            />
          </div>
        ) : activeLink === "Public" ? (
          publicMenuData.length > 0 ? (
            publicMenuData.map((dish) => {
              const { dishName, id, items } = dish;

              return (
                <div
                  className="bg-white rounded-lg shadow-lg p-4 transform hover:scale-105 transition duration-300"
                  key={id}
                >
                  <QRCodeCard
                    dish={dish}
                    dishName={dishName}
                    items={items}
                    isGenerateQrVisible={false}
                    isShareUnshareVisible={false}
                    isEditDeleteVisible={false}
                    isPublic={true}
                    notifyChanges={handleNotifications}
                  />
                </div>
              );
            })
          ) : (
            <div className="col-span-full w-full flex flex-col justify-center items-center py-12 text-center">
              <p className="text-gray-600 text-lg mb-4">
                No public dishes found in the menu.
              </p>
              <button
                className="bg-blue-500 text-white font-semibold py-2 px-6 rounded-lg shadow hover:bg-blue-600 transition duration-300"
                onClick={() => {
                  authToken
                    ? navigate("/add-dish", { state: { isPublic: true } })
                    : navigate("/Login");
                }}
              >
                Add Your First Public Dish
              </button>
            </div>
          )
        ) : activeLink === "Private" ? (
          privateMenuData.length > 0 ? (
            privateMenuData.map((dish) => {
              const { dishName, id, items } = dish;

              return (
                <div
                  className="bg-white rounded-lg shadow-lg p-4 transform hover:scale-105 transition duration-300"
                  key={id}
                >
                  <QRCodeCard
                    dish={dish}
                    dishName={dishName}
                    items={items}
                    notifyChanges={handleNotifications}
                  />
                </div>
              );
            })
          ) : (
            <div className="col-span-full w-full flex flex-col justify-center items-center py-12 text-center">
              <p className="text-gray-600 text-lg mb-4">
                No private dishes found in the menu.
              </p>
              <button
                className="bg-blue-500 text-white font-semibold py-2 px-6 rounded-lg shadow hover:bg-blue-600 transition duration-300"
                onClick={() => {
                  authToken
                    ? navigate("/add-dish", { state: { isPublic: false } })
                    : navigate("/Login");
                }}
              >
                Add Your First Private Dish
              </button>
            </div>
          )
        ) : activeLink === "Shared" ? (
          <>
            <section className="col-span-full">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                Dishes Shared By Others
              </h2>
              {sharedByOthersMenuData.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {sharedByOthersMenuData.map((dish) => (
                    <div
                      className="bg-white rounded-lg shadow-lg p-4 transform hover:scale-105 transition duration-300"
                      key={dish.id}
                    >
                      <QRCodeCard
                        dish={dish}
                        dishName={dish.dishName}
                        items={dish.items}
                        isGenerateQrVisible={false}
                        isShareUnshareVisible={false}
                        isEditDeleteVisible={false}
                        notifyChanges={handleNotifications}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600 text-center py-8">
                  No dishes have been shared with you yet.
                </p>
              )}
            </section>
            <section className="col-span-full">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                Dishes Shared By You
              </h2>
              {sharedByMeMenuData.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {sharedByMeMenuData.map((dish) => (
                    <div
                      className="bg-white rounded-lg shadow-lg p-4 transform hover:scale-105 transition duration-300"
                      key={dish.id}
                    >
                      <QRCodeCard
                        dish={dish}
                        dishName={dish.dishName}
                        items={dish.items}
                        canShare={false}
                        notifyChanges={handleNotifications}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600 text-center py-8">
                  You haven&apos;t shared any dishes yet.
                </p>
              )}
            </section>
          </>
        ) : null}
      </div>
    </>
  );
}

export default AllDishes;
