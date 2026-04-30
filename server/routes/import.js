const router = require('express').Router();
const multer = require('multer');
const csvParser = require('csv-parser');
const { Readable } = require('stream');
const authGuard = require('../middleware/authGuard');
const Flip = require('../models/Flip');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const VALID_WEARS = ['FN', 'MW', 'FT', 'WW', 'BS'];
const VALID_MARKETPLACES = ['skinport', 'buff', 'csfloat', 'steam', 'dmarket'];
const FEE_RATES = { skinport: 0.12, buff: 0.025, csfloat: 0.02, steam: 0.15, dmarket: 0.05 };

const col = (row, ...keys) => {
  for (const k of keys) {
    const val = row[k] ?? row[k.toLowerCase()] ?? row[k.toUpperCase()];
    if (val != null && String(val).trim() !== '') return String(val).trim();
  }
  return undefined;
};

router.use(authGuard);

router.post('/csv', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }

  const rows = await new Promise((resolve, reject) => {
    const results = [];
    Readable.from(req.file.buffer)
      .pipe(csvParser())
      .on('data', (row) => results.push(row))
      .on('end', () => resolve(results))
      .on('error', reject);
  });

  const valid = [];
  const errors = [];

  rows.forEach((row, i) => {
    const lineNum = i + 2;

    const skin = col(row, 'skin', 'name', 'item');
    const marketplace = col(row, 'marketplace', 'market')?.toLowerCase();
    const buyRaw = col(row, 'buy', 'buy_price', 'bought');
    const sellRaw = col(row, 'sell', 'sell_price', 'sold');
    const dateRaw = col(row, 'date', 'bought_at');
    const wear = col(row, 'wear') ?? 'FN';
    const stattrak = ['true', '1', 'yes'].includes(col(row, 'stattrak')?.toLowerCase());
    const note = col(row, 'note') ?? '';

    if (!skin) return errors.push({ line: lineNum, reason: 'Missing skin name' });
    if (!marketplace || !VALID_MARKETPLACES.includes(marketplace))
      return errors.push({ line: lineNum, reason: `Invalid marketplace: ${marketplace}` });
    if (!VALID_WEARS.includes(wear.toUpperCase()))
      return errors.push({ line: lineNum, reason: `Invalid wear: ${wear}` });

    const buyPrice = parseFloat(buyRaw);
    if (isNaN(buyPrice) || buyPrice <= 0)
      return errors.push({ line: lineNum, reason: `Invalid buy price: ${buyRaw}` });

    const boughtAt = dateRaw ? new Date(dateRaw) : new Date();
    if (isNaN(boughtAt.getTime()))
      return errors.push({ line: lineNum, reason: `Invalid date: ${dateRaw}` });

    const sellPrice = sellRaw ? parseFloat(sellRaw) : undefined;
    let fee, netProfit, roi, status;

    if (sellPrice != null && !isNaN(sellPrice) && sellPrice > 0) {
      fee = sellPrice * FEE_RATES[marketplace];
      netProfit = sellPrice - fee - buyPrice;
      roi = (netProfit / buyPrice) * 100;
      status = 'sold';
    } else {
      status = 'holding';
    }

    valid.push({
      userId: req.user.id,
      skin,
      wear: wear.toUpperCase(),
      stattrak,
      marketplace,
      buyPrice,
      sellPrice,
      fee,
      netProfit,
      roi,
      status,
      boughtAt,
      note: note.slice(0, 200),
    });
  });

  const inserted = valid.length ? await Flip.insertMany(valid, { ordered: false }) : [];

  res.json({
    success: true,
    imported: inserted.length,
    skipped: errors.length,
    errors,
  });
});

module.exports = router;
