import { useState, useEffect } from 'react';
import api from '../../services/api';

const DashboardCharts = ({ currentUser }) => {
  const [trends, setTrends] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    const fetchAnalytics = async () => {
      try {
        const res = await api.get(`/analytics/${currentUser._id}`);
        setTrends(res.data.trends || [0, 0, 0, 0, 0, 0, 0]);
        setCategories(res.data.categoryDistribution || []);
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [currentUser]);

  // Pad top and bottom inside SVG viewBox so the baseline never overlaps X-axis labels
  const maxTrend = Math.max(...trends, 1);
  const svgPoints = trends.map((val, i) => {
    const x = 16 + (i / 6) * 568;
    const y = 164 - (val / maxTrend) * 124; // [40..164] inside 200px height
    return { x, y, val };
  });

  const pathD = `M${svgPoints[0].x},${svgPoints[0].y} ` + svgPoints.slice(1).map(p => `L${p.x},${p.y}`).join(' ');
  const areaD = `${pathD} L${svgPoints[svgPoints.length - 1].x},164 L${svgPoints[0].x},164 Z`;

  // Acid-lime → mint → slate palette
  const colors = [
    { stroke: '#b8ff57', bg: 'bg-[#b8ff57]' },
    { stroke: '#64f4c8', bg: 'bg-[#64f4c8]' },
    { stroke: '#e6e6e6', bg: 'bg-[#e6e6e6]' },
    { stroke: '#737373', bg: 'bg-[#737373]' }
  ];

  const circumference = 251;

  let currentOffset = 0;
  const pieCircles = categories.slice(0, 4).map((cat, i) => {
    const strokeDasharray = `${(cat.percentage / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -currentOffset;
    currentOffset += (cat.percentage / 100) * circumference;

    return (
      <circle
        key={cat.name}
        cx="50" cy="50" r="40"
        fill="transparent"
        stroke={colors[i % colors.length].stroke}
        strokeWidth="12"
        strokeDasharray={strokeDasharray}
        strokeDashoffset={strokeDashoffset}
        className="transition-all duration-1000"
      />
    );
  });

  const dayLabels = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dayLabels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
  }

  const topCategory = categories.length > 0
    ? categories.reduce((prev, current) => (prev.percentage > current.percentage) ? prev : current)
    : { name: 'None', percentage: 0 };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
      {/* Line Chart */}
      <div className="glass-card p-5 sm:p-8 border-gradient-premium relative overflow-hidden group">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-xl font-black text-white font-poppins tracking-tight">Booking Trends</h3>
            <p className="text-white/60 text-xs font-bold uppercase tracking-wider mt-1">Last 7 days performance</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#b8ff57] anim-pulse-lime"></span>
            <span className="text-[10px] font-bold text-white/80 uppercase tracking-widest">Bookings</span>
          </div>
        </div>

        <div className="h-64 w-full flex flex-col">
          {/* Chart Plot Area (strictly separated from X-axis labels below) */}
          <div className="flex-1 min-h-0 relative">
            <svg viewBox="0 0 600 180" className="w-full h-full overflow-visible" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b8ff57" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#64f4c8" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="chartStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#b8ff57" />
                  <stop offset="100%" stopColor="#64f4c8" />
                </linearGradient>
              </defs>
              {/* Subtle dashed grid rails */}
              {[40, 102, 164].map((gy) => (
                <line
                  key={gy}
                  x1="16"
                  y1={gy}
                  x2="584"
                  y2={gy}
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeDasharray="4 6"
                  strokeWidth="1"
                />
              ))}
              <path
                d={loading ? 'M16,164 L584,164 Z' : areaD}
                fill="url(#chartGradient)"
                className="transition-all duration-1000"
              />
              <path
                d={loading ? 'M16,164 L584,164' : pathD}
                fill="none"
                stroke="url(#chartStroke)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-all duration-1000"
              />
              {!loading && svgPoints.map((pt, idx) => (
                pt.val > 0 ? (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r="4.5"
                    fill="#b8ff57"
                    stroke="#141519"
                    strokeWidth="2"
                  />
                ) : null
              ))}
            </svg>
          </div>

          {/* Dedicated X-Axis Label Row (never overlapped by stroke) */}
          <div className="pt-3 mt-1 border-t border-white/5 flex items-center justify-between px-2 shrink-0">
            {dayLabels.map((day, i) => (
              <span key={`${day}-${i}`} className="text-[10px] font-black text-white/45 uppercase tracking-widest">
                {day}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Pie Chart / Distribution */}
      <div className="glass-card p-5 sm:p-8 border-gradient-premium relative overflow-hidden group">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-xl font-black text-white font-poppins tracking-tight">Category Distribution</h3>
            <p className="text-white/60 text-xs font-bold uppercase tracking-wider mt-1">Service popularity</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center min-h-64 gap-6 sm:gap-12">
          <div className="relative w-40 h-40 sm:w-48 sm:h-48 shrink-0">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              {categories.length > 0 ? pieCircles : (
                <circle cx="50" cy="50" r="40" fill="transparent" stroke="#333" strokeWidth="12" />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-white font-poppins tracking-tighter">{topCategory.percentage}%</span>
              <span className="text-[10px] font-black text-white/40 uppercase tracking-widest text-center px-2 truncate w-full">{topCategory.name}</span>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-4 sm:block sm:w-auto sm:space-y-4 sm:max-h-48 sm:overflow-y-auto custom-scrollbar sm:pr-2">
            {categories.length > 0 ? categories.slice(0, 4).map((item, i) => (
              <div key={item.name} className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${colors[i % colors.length].bg} shadow-lg`}></div>
                <div>
                  <p className="text-xs font-bold text-white tracking-wide truncate max-w-[80px]">{item.name}</p>
                  <p className="text-[10px] font-bold text-white/60">{item.percentage}%</p>
                </div>
              </div>
            )) : (
              <p className="text-white/40 text-xs font-bold uppercase">No data yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardCharts;
