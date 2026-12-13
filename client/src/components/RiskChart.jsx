import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const colors = { Critical: '#ff5c78', High: '#ff9f5a', Medium: '#f6c85f', Low: '#47c9a5', Passed: '#66718d' };

export default function RiskChart({ data = [] }) {
  const visible = data.filter(item => item.value > 0);
  return (
    <div className="risk-chart-wrap">
      {visible.length ? (
        <>
          <div className="donut-chart">
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie data={visible} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={3} stroke="none">
                  {visible.map(item => <Cell key={item.name} fill={colors[item.name] || '#8b5cf6'} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#121a2c', border: '1px solid #26314a', borderRadius: 10, color: '#edf1ff' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center"><b>{data.reduce((sum, item) => sum + item.value, 0)}</b><span>tests</span></div>
          </div>
          <div className="chart-legend">
            {data.map(item => <div key={item.name}><span className="legend-dot" style={{ background: colors[item.name] }} /><span>{item.name}</span><b>{item.value}</b></div>)}
          </div>
        </>
      ) : <div className="chart-empty">Run a scan to see risk distribution.</div>}
    </div>
  );
}
