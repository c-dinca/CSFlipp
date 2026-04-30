const mongoose = require('mongoose');

const FEE_RATES = {
  skinport: 0.12,
  buff: 0.025,
  csfloat: 0.02,
  steam: 0.15,
  dmarket: 0.05,
};

const flipSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  skin: { type: String, required: true },
  floatValue: { type: Number, min: 0.000001, max: 0.999999 },
  wear: { type: String, enum: ['FN', 'MW', 'FT', 'WW', 'BS'], required: true },
  stattrak: { type: Boolean, default: false },
  marketplace: { type: String, enum: ['skinport', 'buff', 'csfloat', 'steam', 'dmarket'], required: true },
  buyPrice: { type: Number, required: true },
  sellPrice: { type: Number },
  fee: { type: Number },
  netProfit: { type: Number },
  roi: { type: Number },
  status: { type: String, enum: ['holding', 'sold'], default: 'holding' },
  boughtAt: { type: Date, required: true },
  soldAt: { type: Date },
  note: { type: String, maxlength: 200 },
  createdAt: { type: Date, default: Date.now },
});

flipSchema.pre('save', function () {
  if (this.sellPrice != null) {
    const rate = FEE_RATES[this.marketplace];
    this.fee = this.sellPrice * rate;
    this.netProfit = this.sellPrice - this.fee - this.buyPrice;
    this.roi = (this.netProfit / this.buyPrice) * 100;
  }
});

module.exports = mongoose.model('Flip', flipSchema);
