import { useEffect, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import { getStats } from '../api/stats';

const fmt = (n) => `$${Number(n ?? 0).toFixed(2)}`;
const fmtK = (n) => (Math.abs(n) >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${Number(n).toFixed(0)}`);

function MetricCard({ label, value, valueColor, topColor }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderTop: `2px solid ${topColor ?? 'var(--accent)'}`,
      borderRadius: 12,
      padding: '16px 20px',
    }}>
      <p style={{ margin: '0 0 6px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
        {label}
      </p>
      <p style={{ margin: 0, fontSize: 26, fontWeight: 600, color: valueColor ?? 'var(--text-primary)' }}>
        {value}
      </p>
    </div>
  );
}

function FlipHighlight({ label, flip, borderColor }) {
  if (!flip) {
    return (
      <div style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--border)', borderLeft: `3px solid ${borderColor}`, borderRadius: 12, padding: '16px 20px' }}>
        <p style={{ margin: '0 0 8px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>{label}</p>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>No data yet</p>
      </div>
    );
  }
  const positive = flip.netProfit >= 0;
  const profitColor = positive ? 'var(--green)' : 'var(--red)';
  return (
    <div style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--border)', borderLeft: `3px solid ${borderColor}`, borderRadius: 12, padding: '16px 20px' }}>
      <p style={{ margin: '0 0 8px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>{label}</p>
      <p style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{flip.skin}</p>
      <p style={{ margin: '0 0 10px', fontSize: 11, color: 'var(--text-muted)' }}>
        {flip.wear} · <span style={{ textTransform: 'capitalize' }}>{flip.marketplace}</span>
      </p>
      <p style={{ margin: '0 0 2px', fontSize: 22, fontWeight: 700, color: profitColor }}>
        {positive ? '+' : ''}{fmt(flip.netProfit)}
      </p>
      <p style={{ margin: 0, fontSize: 11, color: profitColor, opacity: 0.7 }}>
        ROI {positive ? '+' : ''}{Number(flip.roi ?? 0).toFixed(1)}%
      </p>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px' }}>
      <p style={{ margin: '0 0 4px', fontSize: 11, color: 'var(--text-muted)' }}>{label}</p>
      <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{fmt(payload[0].value)}</p>
    </div>
  );
};

const chartAxisStyle = { fill: 'var(--text-muted)', fontSize: 11 };

function ChartCard({ title, children, empty }) {
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '20px 24px' }}>
      <p style={{ margin: '0 0 16px', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>{title}</p>
      {empty
        ? <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>No sold flips yet.</p>
        : children}
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getStats()
      .then((res) => setStats(res.data))
      .catch(() => setError('Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} style={{ height: 90, background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', animation: 'pulse 1.5s ease-in-out infinite' }} />
          ))}
        </div>
        <div style={{ height: 260, background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', animation: 'pulse 1.5s ease-in-out infinite' }} />
        <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
      </div>
    );
  }

  if (error) return <p style={{ color: 'var(--red)', fontSize: 13 }}>{error}</p>;

  const profitColor = stats.totalProfit > 0 ? 'var(--green)' : stats.totalProfit < 0 ? 'var(--red)' : 'var(--text-primary)';
  const roiColor = stats.avgRoi == null ? 'var(--text-primary)' : stats.avgRoi >= 0 ? 'var(--green)' : 'var(--red)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <MetricCard label="Total Invested" value={fmt(stats.totalInvested)} topColor="var(--accent)" />
        <MetricCard
          label="Total Profit"
          value={`${stats.totalProfit >= 0 ? '+' : ''}${fmt(stats.totalProfit)}`}
          valueColor={profitColor}
          topColor="var(--green)"
        />
        <MetricCard
          label="Avg ROI"
          value={stats.avgRoi == null ? '—' : `${stats.avgRoi >= 0 ? '+' : ''}${Number(stats.avgRoi).toFixed(1)}%`}
          valueColor={roiColor}
          topColor="#5dade2"
        />
        <MetricCard label="Flip Count" value={`${stats.flipCount ?? 0}`} topColor="#f0b429" />
      </div>

      {/* Holding value */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
        <MetricCard
          label="Holding Value"
          value={fmt(stats.holdingValue)}
          topColor="var(--accent)"
        />
        <MetricCard
          label="Holding Count"
          value={`${stats.holdingCount ?? 0} flips`}
          topColor="#e67e22"
        />
      </div>

      {/* Profit by month */}
      <ChartCard title="Profit / month — last 6 months" empty={!stats.profitByMonth?.length}>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={stats.profitByMonth} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="month" tick={chartAxisStyle} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={fmtK} tick={chartAxisStyle} axisLine={false} tickLine={false} width={50} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="profit" stroke="var(--accent)" strokeWidth={2} dot={{ fill: 'var(--accent)', r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Profit by marketplace */}
      <ChartCard title="Profit by marketplace" empty={!stats.profitByMarketplace?.length}>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={stats.profitByMarketplace} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="marketplace" tick={chartAxisStyle} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={fmtK} tick={chartAxisStyle} axisLine={false} tickLine={false} width={50} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="profit" fill="var(--green)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Best / worst */}
      <div style={{ display: 'flex', gap: 14 }}>
        <FlipHighlight label="Best flip" flip={stats.bestFlip} borderColor="var(--green)" />
        <FlipHighlight label="Worst flip" flip={stats.worstFlip} borderColor="var(--red)" />
      </div>

      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
    </div>
  );
}
