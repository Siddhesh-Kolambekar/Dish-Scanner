import { createContext, useState } from "react";

/**
 * Holds the most recently scanned dish for the calorie page.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const FoodContext = createContext();

/**
 * @param {{ children: import("react").ReactNode }} props
 */
export const FoodProvider = ({ children }) => {
  const [foodData, setFoodData] = useState(null);

  const updateFoodData = (data) => {
    setFoodData(data);
  };

  return (
    <FoodContext.Provider value={{ foodData, updateFoodData }}>
      {children}
    </FoodContext.Provider>
  );
};
