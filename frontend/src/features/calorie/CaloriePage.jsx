import { useContext } from "react";
import { Link } from "react-router-dom";

import { FoodContext } from "../../context/food-context";
import CalorieCard from "./CalorieCard";
import CalorieChart from "./CalorieChart";
import DishDetailsTable from "./DishDetailsTable";
import useCalorieItems from "./use-calorie-items";
import { PATHS } from "../../app/paths";

function CaloriePage() {
  const { foodData } = useContext(FoodContext);
  const { items, totalCalories, changeQuantity } = useCalorieItems(foodData);

  return (
    <div className="mt-1 flex flex-col min-h-screen">
      <main className="flex-grow bg-orange-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between">
            <h1 className="text-2xl md:text-3xl font-bold text-blue-600 mb-4 md:mb-8">
              Calorie Tracker
            </h1>

            <Link to={PATHS.SCANNER}>
              <button className="text-white px-3 py-1 rounded-lg bg-blue-500 hover:bg-blue-400">
                Scan Again
              </button>
            </Link>
          </div>

          <div className="flex flex-col lg:flex-row gap-4 md:gap-8">
            <CalorieCard title="Dish Details">
              <DishDetailsTable
                items={items}
                totalCalories={totalCalories}
                onQuantityChange={changeQuantity}
              />
            </CalorieCard>

            <CalorieCard title="Calorie Distribution">
              <CalorieChart items={items} />
            </CalorieCard>
          </div>
        </div>
      </main>
    </div>
  );
}

export default CaloriePage;
