import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { getAuthToken } from "../../lib/storage";
import DishCardList from "./DishCardList";
import { DISH_TAB_LIST, DISH_TABS } from "./dish-tabs";
import useDishLists from "./hooks/use-dish-lists";
import { PATHS } from "../../app/paths";

const GRID_CLASSES =
  "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6";

const getInitialTab = (locationState) =>
  locationState?.isPublic === false ? DISH_TABS.PRIVATE : DISH_TABS.PUBLIC;

function LoadingIndicator() {
  return (
    <div className="col-span-full w-full flex justify-center items-center py-12">
      <img
        className="w-64 h-64 animate-pulse"
        src="https://ik.imagekit.io/m9qnay09g/Animation%20-%201737285406045.gif?updatedAt=1737286046150"
        alt="Loading"
      />
    </div>
  );
}

function EmptyDishList({ label, onAdd }) {
  return (
    <div className="col-span-full w-full flex flex-col justify-center items-center py-12 text-center">
      <p className="text-gray-600 text-lg mb-4">
        No {label.toLowerCase()} dishes found in the menu.
      </p>
      <button
        className="bg-blue-500 text-white font-semibold py-2 px-6 rounded-lg shadow hover:bg-blue-600 transition duration-300"
        onClick={onAdd}
      >
        Add Your First {label} Dish
      </button>
    </div>
  );
}

function SharedSection({ title, emptyText, dishes, onChange, cardProps }) {
  return (
    <section className="col-span-full">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">{title}</h2>
      {dishes.length > 0 ? (
        <div className={GRID_CLASSES}>
          <DishCardList
            dishes={dishes}
            onChange={onChange}
            cardProps={cardProps}
          />
        </div>
      ) : (
        <p className="text-gray-600 text-center py-8">{emptyText}</p>
      )}
    </section>
  );
}

function AllDishesPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const authToken = getAuthToken();
  const [activeTab, setActiveTab] = useState(() =>
    getInitialTab(location.state),
  );
  const lists = useDishLists(activeTab);

  const goToAddDish = (isPublic) =>
    authToken
      ? navigate(PATHS.ADD_DISH, { state: { isPublic } })
      : navigate(PATHS.LOGIN);

  const renderTabContent = () => {
    if (activeTab === DISH_TABS.SHARED) {
      return (
        <>
          <SharedSection
            title="Dishes Shared By Others"
            emptyText="No dishes have been shared with you yet."
            dishes={lists.sharedWithMe}
            onChange={lists.refresh}
            cardProps={{
              isShareUnshareVisible: false,
              isEditDeleteVisible: false,
            }}
          />
          <SharedSection
            title="Dishes Shared By You"
            emptyText="You haven't shared any dishes yet."
            dishes={lists.sharedByMe}
            onChange={lists.refresh}
            cardProps={{ canShare: false }}
          />
        </>
      );
    }

    const isPublicTab = activeTab === DISH_TABS.PUBLIC;
    const dishes = isPublicTab ? lists.publicDishes : lists.privateDishes;

    return dishes.length > 0 ? (
      <DishCardList dishes={dishes} onChange={lists.refresh} />
    ) : (
      <EmptyDishList label={activeTab} onAdd={() => goToAddDish(isPublicTab)} />
    );
  };

  return (
    <>
      <div className="flex justify-between items-center px-6 py-4 bg-blue-100 shadow-md rounded-lg">
        <div className="hidden md:flex md:items-center md:space-x-8">
          {DISH_TAB_LIST.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="text-gray-600 hover:text-gray-900 transition-colors duration-200 text-sm font-medium"
            >
              {tab.toUpperCase()}
            </button>
          ))}
        </div>
        {activeTab !== DISH_TABS.SHARED && (
          <button
            className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold px-5 rounded-lg shadow-lg hover:shadow-xl transition duration-300"
            onClick={() => goToAddDish(activeTab === DISH_TABS.PUBLIC)}
          >
            ➕ Add {activeTab} Dish
          </button>
        )}
      </div>

      <div className={`p-6 ${GRID_CLASSES}`}>
        {lists.isLoading ? <LoadingIndicator /> : renderTabContent()}
      </div>
    </>
  );
}

export default AllDishesPage;
