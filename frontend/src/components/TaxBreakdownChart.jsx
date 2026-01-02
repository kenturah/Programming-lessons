import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const COLORS = ['#064E3B', '#065F46', '#84CC16', '#65A30D', '#F97316'];

const TaxBreakdownChart = ({ breakdown }) => {
  // Filter out brackets with zero tax
  const chartData = breakdown
    .filter(item => item.tax > 0)
    .map(item => ({
      name: item.bracket,
      value: item.tax,
      rate: item.rate
    }));

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 rounded-sm shadow-lg border-2 border-deep-forest">
          <p className="font-semibold text-deep-forest">{payload[0].name}</p>
          <p className="text-sm text-gray-600">Rate: {(payload[0].payload.rate * 100).toFixed(0)}%</p>
          <p className="font-mono font-bold text-lg text-deep-forest mt-1">
            {formatCurrency(payload[0].value)}
          </p>
        </div>
      );
    }
    return null;
  };

  if (chartData.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No tax to display (income below taxable threshold)
      </div>
    );
  }

  return (
    <div className="w-full h-80" data-testid="tax-breakdown-chart">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
            outerRadius={100}
            fill="#8884d8"
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value, entry) => `${value}: ${formatCurrency(entry.payload.value)}`}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TaxBreakdownChart;