/** @param {{ title: string, children: import("react").ReactNode }} props */
function CalorieCard({ title, children }) {
  return (
    <div className="w-full lg:w-1/2 bg-white rounded-lg shadow-md overflow-hidden">
      <div className="p-4 md:p-6 border-b border-gray-200">
        <h2 className="text-xl md:text-2xl font-semibold text-blue-600">
          {title}
        </h2>
      </div>
      <div className="p-4 md:p-6">{children}</div>
    </div>
  );
}

export default CalorieCard;
