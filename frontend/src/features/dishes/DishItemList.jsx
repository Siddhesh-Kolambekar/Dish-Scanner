// Normalize items stored as an array or as an object keyed by index.
const toItemArray = (items) => {
  if (Array.isArray(items)) return items;
  if (items && typeof items === "object") return Object.values(items);
  return [];
};

/** @param {{ items: object[] | Record<string, object> }} props */
function DishItemList({ items }) {
  return (
    <ul className="qr-item-list">
      {toItemArray(items).map((item, index) => (
        <li className="qr-item" key={index}>
          <span>{item?.name}</span>
          <span>
            Qty: {item?.quantity}, Cal: {item?.calories}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default DishItemList;
