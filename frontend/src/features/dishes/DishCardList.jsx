import DishCard from "./DishCard";

/**
 * Renders each dish as a card inside the standard hover-scale wrapper.
 * `cardProps` are passed through to every DishCard.
 *
 * @param {{ dishes: object[], onChange: (dishId: string) => void, cardProps?: object }} props
 */
function DishCardList({ dishes, onChange, cardProps }) {
  return dishes.map((dish) => (
    <div
      className="bg-white rounded-lg shadow-lg p-4 transform hover:scale-105 transition duration-300"
      key={dish.id}
    >
      <DishCard dish={dish} notifyChanges={onChange} {...cardProps} />
    </div>
  ));
}

export default DishCardList;
