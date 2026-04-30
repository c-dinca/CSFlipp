import { useState } from 'react';
import toast from 'react-hot-toast';
import useFlipsStore from '../store/flipsStore';

const fmt = (n) => (n == null ? '—' : `$${Number(n).toFixed(2)}`);
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString() : '—');

const FEE_RATES = { skinport: 0.12, buff: 0.025, csfloat: 0.02, steam: 0.15, dmarket: 0.05 };
const TODAY = new Date().toISOString().slice(0, 10);
const NOW = Date.now();

function fmtHolding(boughtAt) {
  if (!boughtAt) return { text: '—', color: 'var(--text-muted)' };
  const days = Math.floor((NOW - new Date(boughtAt).getTime()) / 86400000);
  let text;
  if (days < 1) text = '<1d';
  else if (days < 7) text = `${days}d`;
  else if (days < 30) text = `${Math.floor(days / 7)}w`;
  else if (days < 365) text = `${Math.floor(days / 30)}m`;
  else text = `${Math.floor(days / 365)}y`;
  const color = days < 7 ? 'var(--green)' : days <= 30 ? '#f0b429' : 'var(--red)';
  return { text, color };
}

const WEAR_COLORS = { FN: '#00d4aa', MW: '#5dade2', FT: '#f0b429', WW: '#e67e22', BS: '#e74c3c' };
const MP_COLORS = { skinport: '#6c5ce7', buff: '#e17055', csfloat: '#00b894', steam: '#74b9ff', dmarket: '#fd79a8' };

function WearBadge({ wear }) {
  const color = WEAR_COLORS[wear] ?? '#8888aa';
  return (
    <span style={{
      background: `${color}1e`,
      color,
      border: `1px solid ${color}44`,
      borderRadius: 20,
      fontSize: 11,
      padding: '2px 8px',
      fontWeight: 500,
      whiteSpace: 'nowrap',
    }}>
      {wear}
    </span>
  );
}

function StatusBadge({ status }) {
  const color = status === 'sold' ? 'var(--green)' : '#f0b429';
  const bg = status === 'sold' ? 'var(--green-dim)' : 'rgba(240,180,41,0.12)';
  return (
    <span style={{
      background: bg, color,
      border: `1px solid ${color}44`,
      borderRadius: 20, fontSize: 11,
      padding: '2px 9px', fontWeight: 500,
    }}>
      {status}
    </span>
  );
}

function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 12 }).map((_, i) => (
        <td key={i} style={{ padding: '12px 14px' }}>
          <div style={{ height: 12, background: 'var(--bg-elevated)', borderRadius: 4, animation: 'pulse 1.5s ease-in-out infinite' }} />
        </td>
      ))}
    </tr>
  );
}

const TH = ({ children }) => (
  <th style={{
    padding: '10px 14px', fontSize: 11, textTransform: 'uppercase',
    letterSpacing: '0.08em', color: 'var(--text-muted)',
    fontWeight: 500, whiteSpace: 'nowrap', textAlign: 'left',
  }}>
    {children}
  </th>
);

export default function FlipTable() {
  const { flips, loading, removeFlip, updateFlip } = useFlipsStore();
  const [marking, setMarking] = useState({ id: null, sellPrice: '', soldAt: TODAY, submitting: false });

  const resetMarking = () => setMarking({ id: null, sellPrice: '', soldAt: TODAY, submitting: false });

  const handleDelete = async (flip) => {
    if (!window.confirm(`Delete "${flip.skin}"?`)) return;
    try {
      await removeFlip(flip._id);
      toast.success('Flip deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handleMarkSold = async (flip) => {
    if (!marking.sellPrice || parseFloat(marking.sellPrice) <= 0)
      return toast.error('Enter a valid sell price');

    setMarking((m) => ({ ...m, submitting: true }));
    try {
      const updated = await updateFlip(flip._id, {
        sellPrice: parseFloat(marking.sellPrice),
        soldAt: new Date(marking.soldAt),
        status: 'sold',
      });
      resetMarking();
      const p = updated?.netProfit;
      const profitStr = p != null
        ? ` Profit: ${p >= 0 ? '+' : ''}$${Math.abs(p).toFixed(2)}`
        : '';
      toast.success(`Flip marked as sold!${profitStr}`);
    } catch {
      toast.error('Failed to update');
      setMarking((m) => ({ ...m, submitting: false }));
    }
  };

  const COLS = ['Skin', 'Wear', 'Marketplace', 'Buy', 'Sell', 'Fee', 'Net Profit', 'Status', 'Holding', 'Date', 'Actions'];

  return (
    <div style={{ overflowX: 'auto', borderRadius: 12, border: '1px solid var(--border)' }}>
      <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
            {COLS.map((c) => <TH key={c}>{c}</TH>)}
          </tr>
        </thead>

        <tbody>
          {loading && flips.length === 0 && (
            <><SkeletonRow /><SkeletonRow /><SkeletonRow /></>
          )}

          {!loading && flips.length === 0 && (
            <tr>
              <td colSpan={12} style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>                
                No flips yet. Add your first flip above.
              </td>
            </tr>
          )}

          {flips.map((flip) => {
            const profit = flip.netProfit;
            const profitColor = profit == null ? 'var(--text-muted)' : profit >= 0 ? 'var(--green)' : 'var(--red)';
            const isMarking = marking.id === flip._id;

            return (
              <>
                <tr
                  key={flip._id}
                  style={{
                    background: 'var(--bg-card)',
                    borderBottom: '1px solid var(--border)',
                    transition: 'background 150ms',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-card)'}
                >
                  {/* Skin */}
                  <td style={{ padding: '11px 14px', color: 'var(--text-primary)', fontWeight: 500, whiteSpace: 'nowrap' }}>
                    {flip.stattrak && (
                      <span style={{ fontSize: 10, fontWeight: 600, color: '#f0b429', marginRight: 5, background: 'rgba(240,180,41,0.12)', padding: '1px 5px', borderRadius: 4 }}>ST</span>
                    )}
                    {flip.skin}
                  </td>

                  {/* Wear */}
                  <td style={{ padding: '11px 14px' }}><WearBadge wear={flip.wear} /></td>

                  {/* Marketplace */}
                  <td style={{ padding: '11px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: MP_COLORS[flip.marketplace] ?? '#8888aa', flexShrink: 0 }} />
                      <span style={{ color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{flip.marketplace}</span>
                    </div>
                  </td>

                  {/* Buy */}
                  <td style={{ padding: '11px 14px', color: 'var(--text-secondary)' }}>{fmt(flip.buyPrice)}</td>

                  {/* Sell */}
                  <td style={{ padding: '11px 14px', color: 'var(--text-secondary)' }}>{fmt(flip.sellPrice)}</td>

                  {/* Fee */}
                  <td style={{ padding: '11px 14px', color: 'var(--text-muted)' }}>{fmt(flip.fee)}</td>

                  {/* Net profit + ROI */}
                  <td style={{ padding: '11px 14px' }}>
                    <div style={{ fontWeight: 600, color: profitColor }}>{fmt(profit)}</div>
                    {flip.roi != null && (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                        {flip.roi >= 0 ? '+' : ''}{Number(flip.roi).toFixed(1)}%
                      </div>
                    )}
                  </td>

                  {/* Status */}
                  <td style={{ padding: '11px 14px' }}><StatusBadge status={flip.status} /></td>

                  {/* Holding */}
                  <td style={{ padding: '11px 14px' }}>
                    {flip.status === 'holding' ? (() => {
                      const h = fmtHolding(flip.boughtAt);
                      return <span style={{ fontWeight: 600, fontSize: 12, color: h.color }}>{h.text}</span>;
                    })() : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>

                  {/* Date */}
                  <td style={{ padding: '11px 14px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{fmtDate(flip.boughtAt)}</td>

                  {/* Actions */}
                  <td style={{ padding: '11px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {flip.status === 'holding' && (
                        <button
                          className="btn-ghost-green"
                          onClick={() => isMarking ? resetMarking() : setMarking({ id: flip._id, sellPrice: '', soldAt: TODAY, submitting: false })}
                        >
                          Mark sold
                        </button>
                      )}
                      <button className="btn-ghost-red" onClick={() => handleDelete(flip)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>

                {/* Inline mark-sold row */}
                {isMarking && (() => {
                  const sell = parseFloat(marking.sellPrice);
                  const rate = FEE_RATES[flip.marketplace] ?? 0;
                  const fee = sell ? sell * rate : null;
                  const net = sell ? sell - fee - flip.buyPrice : null;
                  const netColor = net == null ? 'var(--text-muted)' : net >= 0 ? 'var(--green)' : 'var(--red)';

                  return (
                    <tr key={`${flip._id}-mark`} style={{
                      background: 'rgba(0,212,170,0.04)',
                      borderBottom: '1px solid var(--border)',
                      borderLeft: '3px solid var(--green)',
                    }}>
                      <td colSpan={12} style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                          {/* Sell price */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <label style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Sell price ($)</label>
                            <input
                              type="number" min="0" step="0.01"
                              className="field"
                              style={{ width: 110 }}
                              placeholder="0.00"
                              value={marking.sellPrice}
                              onChange={e => setMarking(m => ({ ...m, sellPrice: e.target.value }))}
                              autoFocus
                            />
                          </div>

                          {/* Sold at */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <label style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Sold at</label>
                            <input
                              type="date"
                              className="field"
                              style={{ width: 148 }}
                              value={marking.soldAt}
                              onChange={e => setMarking(m => ({ ...m, soldAt: e.target.value }))}
                            />
                          </div>

                          {/* Live preview */}
                          {net !== null && (
                            <div style={{
                              display: 'flex', alignItems: 'center', gap: 10,
                              background: 'var(--bg-elevated)',
                              border: '1px solid var(--border)',
                              borderRadius: 7, padding: '5px 12px', fontSize: 12,
                            }}>
                              <span style={{ color: 'var(--text-muted)' }}>
                                Fee: <span style={{ color: 'var(--text-secondary)' }}>${fee.toFixed(2)}</span>
                              </span>
                              <span style={{ color: 'var(--text-muted)' }}>·</span>
                              <span style={{ color: netColor, fontWeight: 600 }}>
                                {net >= 0 ? '+' : ''}${net.toFixed(2)}
                              </span>
                              <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                                ({net >= 0 ? '+' : ''}{((net / flip.buyPrice) * 100).toFixed(1)}% ROI)
                              </span>
                            </div>
                          )}

                          {/* Buttons */}
                          <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
                            <button
                              className="btn-ghost-green"
                              onClick={() => handleMarkSold(flip)}
                              disabled={marking.submitting}
                              style={{ opacity: marking.submitting ? 0.6 : 1 }}
                            >
                              {marking.submitting ? 'Saving…' : 'Confirm sale'}
                            </button>
                            <button className="btn-ghost-red" onClick={resetMarking}>
                              Cancel
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })()}
              </>
            );
          })}
        </tbody>
      </table>

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }`}</style>
    </div>
  );
}
