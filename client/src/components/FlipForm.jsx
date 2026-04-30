import { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import useFlipsStore from '../store/flipsStore';

const WEAR_OPTIONS = ['FN', 'MW', 'FT', 'WW', 'BS'];
const MARKETPLACE_OPTIONS = ['skinport', 'buff', 'csfloat', 'steam', 'dmarket'];
const FEE_RATES = { skinport: 0.12, buff: 0.025, csfloat: 0.02, steam: 0.15, dmarket: 0.05 };

const EMPTY = { skin: '', floatValue: '', wear: 'FN', stattrak: false, marketplace: 'skinport', buyPrice: '', sellPrice: '', boughtAt: '', note: '' };

function Label({ children }) {
  return (
    <label style={{ display: 'block', marginBottom: 6, fontSize: 12, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
      {children}
    </label>
  );
}

function Row({ children, gap = 12 }) {
  return <div style={{ display: 'flex', gap, flex: 1 }}>{children}</div>;
}

function Field({ style, ...props }) {
  return <div style={{ flex: 1, ...style }}>{props.children}</div>;
}

export default function FlipForm({ onSuccess }) {
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const { addFlip } = useFlipsStore();

  const preview = useMemo(() => {
    const sell = parseFloat(form.sellPrice);
    const buy = parseFloat(form.buyPrice);
    if (!sell || !buy || sell <= 0) return null;
    const fee = sell * FEE_RATES[form.marketplace];
    const receive = sell - fee;
    const netProfit = receive - buy;
    const roi = (netProfit / buy) * 100;
    return { fee, receive, netProfit, roi };
  }, [form.sellPrice, form.buyPrice, form.marketplace]);

  const set = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((p) => ({ ...p, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await addFlip({
        ...form,
        buyPrice: parseFloat(form.buyPrice),
        sellPrice: form.sellPrice ? parseFloat(form.sellPrice) : undefined,
        floatValue: form.floatValue ? parseFloat(form.floatValue) : undefined,
        boughtAt: new Date(form.boughtAt),
        status: form.sellPrice ? 'sold' : 'holding',
      });
      setForm(EMPTY);
      toast.success('Flip added!');
      onSuccess?.();
    } catch {
      toast.error('Failed to add flip.');
    } finally {
      setSubmitting(false);
    }
  };

  const mpLabel = form.marketplace.charAt(0).toUpperCase() + form.marketplace.slice(1);
  const mpFee = (FEE_RATES[form.marketplace] * 100).toFixed(1);

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Skin + Float */}
      <Row>
        <div style={{ flex: 1 }}>
          <Label>Skin name</Label>
          <input required type="text" className="field" placeholder="AK-47 | Redline" value={form.skin} onChange={set('skin')} />
        </div>
        <div style={{ flex: '0 0 130px' }}>
          <Label>Float <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>optional</span></Label>
          <input type="number" min="0.000001" max="0.999999" step="0.000001" className="field" placeholder="0.000000" value={form.floatValue} onChange={set('floatValue')} />
        </div>
      </Row>

      {/* Wear + StatTrak */}
      <Row>
        <div style={{ flex: 1 }}>
          <Label>Wear</Label>
          <select className="field" value={form.wear} onChange={set('wear')}>
            {WEAR_OPTIONS.map((w) => <option key={w}>{w}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: 2 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer', paddingBottom: 9 }}>
            <input type="checkbox" checked={form.stattrak} onChange={set('stattrak')} />
            StatTrak
          </label>
        </div>
      </Row>

      {/* Marketplace */}
      <div>
        <Label>Marketplace</Label>
        <select className="field" value={form.marketplace} onChange={set('marketplace')}>
          {MARKETPLACE_OPTIONS.map((m) => <option key={m}>{m}</option>)}
        </select>
      </div>

      {/* Buy / Sell */}
      <Row>
        <div style={{ flex: 1 }}>
          <Label>Buy price ($)</Label>
          <input required type="number" min="0" step="0.01" className="field" placeholder="0.00" value={form.buyPrice} onChange={set('buyPrice')} />
        </div>
        <div style={{ flex: 1 }}>
          <Label>Sell price ($) <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>optional</span></Label>
          <input type="number" min="0" step="0.01" className="field" placeholder="0.00" value={form.sellPrice} onChange={set('sellPrice')} />
        </div>
      </Row>

      {/* Live fee preview */}
      {preview && (
        <div style={{
          background: 'var(--accent-glow)',
          border: '1px solid rgba(108,92,231,0.2)',
          borderRadius: 8,
          padding: '10px 14px',
          fontSize: 12,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '6px 12px',
          lineHeight: 1.6,
        }}>
          <span style={{ color: 'var(--text-secondary)' }}>
            Fee ({mpLabel} {mpFee}%):&nbsp;
            <strong style={{ color: 'var(--text-primary)' }}>${preview.fee.toFixed(2)}</strong>
          </span>
          <span style={{ color: 'var(--text-muted)' }}>→</span>
          <span style={{ color: 'var(--text-secondary)' }}>
            You receive:&nbsp;
            <strong style={{ color: 'var(--text-primary)' }}>${preview.receive.toFixed(2)}</strong>
          </span>
          <span style={{ color: 'var(--text-muted)' }}>→</span>
          <strong style={{ color: preview.netProfit >= 0 ? 'var(--green)' : 'var(--red)' }}>
            Net profit: {preview.netProfit >= 0 ? '+' : ''}${preview.netProfit.toFixed(2)}
          </strong>
        </div>
      )}

      {/* Bought at */}
      <div>
        <Label>Bought at</Label>
        <input required type="date" className="field" value={form.boughtAt} onChange={set('boughtAt')} />
      </div>

      {/* Note */}
      <div>
        <Label>Note <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>optional</span></Label>
        <textarea rows={2} maxLength={200} className="field" placeholder="e.g. bought low during sale" value={form.note} onChange={set('note')} />
      </div>

      <button type="submit" disabled={submitting} className="btn-primary" style={{ marginTop: 4 }}>
        {submitting ? 'Adding…' : 'Add flip'}
      </button>
    </form>
  );
}
