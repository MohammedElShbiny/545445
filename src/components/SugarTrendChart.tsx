import React, { memo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface SugarTrendChartProps {
  data: Array<{ timeStr: string; value: number; label: string }>;
  language: string;
}

const SugarTrendChart: React.FC<SugarTrendChartProps> = memo(({ data, language }) => {
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold">
        {language === 'ar' ? 'لا توجد بيانات' : 'No Data'}
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="timeStr" hide />
        <YAxis domain={['auto', 'auto']} stroke="#a1a1aa" fontSize={12} tickFormatter={(val) => Math.round(val).toString()} />
        <Tooltip
          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          itemStyle={{ fontWeight: 'bold' }}
          labelStyle={{ color: '#71717a', fontSize: '12px' }}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke="#10b981"
          strokeWidth={3}
          dot={{ r: 4, strokeWidth: 2 }}
          activeDot={{ r: 6 }}
          name={language === 'ar' ? 'سكر الدم' : 'Blood Sugar'}
        />
      </LineChart>
    </ResponsiveContainer>
  );
});

SugarTrendChart.displayName = 'SugarTrendChart';
export default SugarTrendChart;
