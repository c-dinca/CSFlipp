import { useEffect, useMemo } from 'react';
import useFlipsStore from '../store/flipsStore';
import FlipForm from '../components/FlipForm';
import FlipTable from '../components/FlipTable';

const fmt = (n) => `$${Number(n ?? 0).toFixed(2)}`;

function Dots({ color }) {
  return (
    <div style={{ position: 'absolute', bottom: 14, right: 16, display: 'flex', gap: 4, alignItems: 'center' }}>
      {[0.3, 0.6, 1].map((o, i) => (
        <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: color, opacity: o }} />
      ))}
    </div>
  );
}

function StatCard({ label, value, sub, valueColor, topColor, dotColor }) {
  return (
    <div style={{
      position: 'relative',
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderTop: `2px solid ${topColor}`,
      borderRadius: 12,
      padding: '16px 20px 20px',
    }}>
      <p style={{ margin: '0 0 6px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
        {label}
      </p>
      <p style={{ margin: 0, fontSize: 28, fontWeight: 600, lineHeight: 1.15, color: valueColor ?? 'var(--text-primary)' }}>
        {value}
      </p>
      {sub && (
        <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{sub}</p>
      )}
      <Dots color={dotColor} />
    </div>
  );
}

export default function JournalPage() {
  const { flips, fetchFlips } = useFlipsStore();

  useEffect(() => { fetchFlips(); }, [fetchFlips]);

  const stats = useMemo(() => {
    const totalInvested = flips.reduce((s, f) => s + (f.buyPrice ?? 0), 0);
    const sold = flips.filter((f) => f.status === 'sold' && f.netProfit != null);
    const netProfit = sold.reduce((s, f) => s + f.netProfit, 0);
    const avgRoi = sold.length ? sold.reduce((s, f) => s + f.roi, 0) / sold.length : null;
    const bestFlip = sold.length ? sold.reduce((b, f) => (f.netProfit > b.netProfit ? f : b)) : null;
    return { totalInvested, netProfit, avgRoi, bestFlip };
  }, [flips]);

  const profitColor = stats.netProfit > 0 ? 'var(--green)' : stats.netProfit < 0 ? 'var(--red)' : 'var(--text-primary)';
  const roiColor = stats.avgRoi == null ? 'var(--text-primary)' : stats.avgRoi >= 0 ? 'var(--green)' : 'var(--red)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <StatCard
          label="Total Invested"
          value={fmt(stats.totalInvested)}
          topColor="var(--accent)"
          dotColor="var(--accent)"
        />
        <StatCard
          label="Net Profit"
          value={`${stats.netProfit >= 0 ? '+' : ''}${fmt(stats.netProfit)}`}
          valueColor={profitColor}
          sub={`${flips.filter((f) => f.status === 'sold').length} flips sold`}
          topColor="var(--green)"
          dotColor="var(--green)"
        />
        <StatCard
          label="Avg ROI"
          value={stats.avgRoi == null ? '—' : `${stats.avgRoi >= 0 ? '+' : ''}${stats.avgRoi.toFixed(1)}%`}
          valueColor={roiColor}
          topColor="#5dade2"
          dotColor="#5dade2"
        />
        <StatCard
          label="Best Flip"
          value={stats.bestFlip ? fmt(stats.bestFlip.netProfit) : '—'}
          sub={stats.bestFlip?.skin}
          valueColor="var(--green)"
          topColor="#f0b429"
          dotColor="#f0b429"
        />
      </div>

      {/* Form card */}
      <div style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        padding: '20px 24px',
      }}>
        <p style={{ margin: '0 0 16px', fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
          Add flip
        </p>
        <FlipForm />
      </div>

      {/* Table */}
      <FlipTable />
    </div>
  );
}
