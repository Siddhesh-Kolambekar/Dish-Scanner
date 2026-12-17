import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/** @param {{ items: {name: string, quantity: number, calories: number}[] }} props */
function CalorieChart({ items }) {
  const chartData = items.map((item) => ({
    name: item.name,
    calories: item.quantity * item.calories,
  }));

  return (
    <div className="h-64 md:h-96">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="calories" fill="#2563eb" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default CalorieChart;
