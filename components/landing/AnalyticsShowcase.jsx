'use client';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

const PURCHASE_TREND = [
  { month: 'Jul', spend: 11760, forecast: 12100 },
  { month: 'Aug', spend: 8820, forecast: 9400 },
  { month: 'Sep', spend: 14910, forecast: 14200 },
  { month: 'Oct', spend: 10290, forecast: 10900 },
  { month: 'Nov', spend: 13073, forecast: 13200 },
  { month: 'Dec', spend: 5901, forecast: 11800 },
];

const CATEGORY_COSTS = [
  { category: 'Grains', value: 7850 },
  { category: 'Poultry', value: 5760 },
  { category: 'Dairy', value: 6784 },
  { category: 'Oils', value: 3864 },
  { category: 'Produce', value: 1096 },
];

export function AnalyticsShowcase() {
  return (
    <div className="space-y-6">
      {/* 4 Key Operational Visual Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#111318]/10 bg-white p-5">
          <p className="text-xs text-[#787c87]">Food cost ratio (est.)</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-[#111318]">
            28.4%
          </p>
          <p className="mt-1 text-xs text-[#0F766E]">-1.2% vs prior period</p>
        </div>
        <div className="rounded-xl border border-[#111318]/10 bg-white p-5">
          <p className="text-xs text-[#787c87]">Inventory value</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-[#111318]">
            ₹25,354
          </p>
          <p className="mt-1 text-xs text-[#575b66]">Across 8 tracked SKUs</p>
        </div>
        <div className="rounded-xl border border-[#111318]/10 bg-white p-5">
          <p className="text-xs text-[#787c87]">Tracked waste</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-amber-700">
            2.1%
          </p>
          <p className="mt-1 text-xs text-[#575b66]">Logged via stock movements</p>
        </div>
        <div className="rounded-xl border border-[#111318]/10 bg-white p-5">
          <p className="text-xs text-[#787c87]">Forecasted demand</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-[#111318]">
            ₹11,800
          </p>
          <p className="mt-1 text-xs text-[#575b66]">Next 30-day replenishment</p>
        </div>
      </div>

      {/* Asymmetric Chart Pair */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-[#111318]/10 bg-white p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#111318]">
              Purchase trends vs forecasted demand
            </h3>
            <p className="text-xs text-[#787c87]">
              6-month supplier spend overlaid with projected replenishment baseline (INR)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={PURCHASE_TREND}>
                <defs>
                  <linearGradient id="marbleTealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#787c87' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#787c87' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '0.5rem',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="spend"
                  name="Actual spend"
                  stroke="#0F766E"
                  strokeWidth={2}
                  fill="url(#marbleTealGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="forecast"
                  name="Forecast"
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#111318]/10 bg-white p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#111318]">
              Inventory value by category
            </h3>
            <p className="text-xs text-[#787c87]">Current on-hand stock valuation (INR)</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CATEGORY_COSTS} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#787c87' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={64}
                  tick={{ fontSize: 12, fill: '#111318' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '0.5rem',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" name="Value" fill="#111318" radius={[0, 4, 4, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
