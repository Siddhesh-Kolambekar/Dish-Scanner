const HEADER_CELL_CLASSES =
  "text-left py-2 md:py-3 px-2 md:px-4 font-semibold text-gray-500";
const QUANTITY_BUTTON_CLASSES =
  "px-2 md:px-3 py-1 rounded-lg bg-yellow-200 hover:bg-yellow-300";

/**
 * Items of a scanned dish with +/- quantity controls and a total row.
 *
 * @param {{
 *   items: {name: string, quantity: number, calories: number}[],
 *   totalCalories: number,
 *   onQuantityChange: (itemName: string, delta: number) => void,
 * }} props
 */
function DishDetailsTable({ items, totalCalories, onQuantityChange }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200">
            <th className={HEADER_CELL_CLASSES}>Item</th>
            <th className={HEADER_CELL_CLASSES}>Qty</th>
            <th className={HEADER_CELL_CLASSES}>Cal</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.name} className="border-b border-gray-100">
              <td className="py-2 md:py-3 px-2 md:px-4 text-gray-600">
                {item.name}
              </td>
              <td className="py-2 md:py-3 px-2 md:px-4">
                <div className="flex items-center gap-2 md:gap-4">
                  <button
                    onClick={() => onQuantityChange(item.name, -1)}
                    className={QUANTITY_BUTTON_CLASSES}
                  >
                    -
                  </button>
                  <input
                    type="text"
                    value={item.quantity}
                    readOnly
                    className="w-8 md:w-12 text-center border border-gray-300 rounded-lg"
                  />
                  <button
                    onClick={() => onQuantityChange(item.name, 1)}
                    className={QUANTITY_BUTTON_CLASSES}
                  >
                    +
                  </button>
                </div>
              </td>
              <td className="py-2 md:py-3 px-2 md:px-4 text-gray-600">
                {item.quantity * item.calories}
              </td>
            </tr>
          ))}
          <tr className="bg-yellow-100">
            <td
              colSpan="2"
              className="py-3 md:py-4 px-2 md:px-4 font-semibold text-gray-600"
            >
              Total Calories
            </td>
            <td className="py-3 md:py-4 px-2 md:px-4 font-semibold text-blue-600">
              {totalCalories}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default DishDetailsTable;
