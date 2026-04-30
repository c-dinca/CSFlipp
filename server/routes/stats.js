const router = require('express').Router();
const mongoose = require('mongoose');
const authGuard = require('../middleware/authGuard');
const Flip = require('../models/Flip');

router.use(authGuard);

router.get('/', async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const [result] = await Flip.aggregate([
    { $match: { userId } },
    {
      $facet: {
        overview: [
          {
            $group: {
              _id: null,
              totalInvested: { $sum: '$buyPrice' },
              flipCount: { $sum: 1 },
              holdingCount: { $sum: { $cond: [{ $eq: ['$status', 'holding'] }, 1, 0] } },
              holdingValue: { $sum: { $cond: [{ $eq: ['$status', 'holding'] }, '$buyPrice', 0] } },
            },
          },
        ],
        sold: [
          { $match: { status: 'sold', netProfit: { $exists: true } } },
          {
            $group: {
              _id: null,
              totalProfit: { $sum: '$netProfit' },
              avgRoi: { $avg: '$roi' },
              bestProfit: { $max: '$netProfit' },
              worstProfit: { $min: '$netProfit' },
            },
          },
        ],
        bestFlip: [
          { $match: { status: 'sold', netProfit: { $exists: true } } },
          { $sort: { netProfit: -1 } },
          { $limit: 1 },
        ],
        worstFlip: [
          { $match: { status: 'sold', netProfit: { $exists: true } } },
          { $sort: { netProfit: 1 } },
          { $limit: 1 },
        ],
        profitByMarketplace: [
          { $match: { status: 'sold', netProfit: { $exists: true } } },
          { $group: { _id: '$marketplace', profit: { $sum: '$netProfit' } } },
          { $sort: { profit: -1 } },
          { $project: { _id: 0, marketplace: '$_id', profit: 1 } },
        ],
        profitByMonth: [
          {
            $match: {
              status: 'sold',
              netProfit: { $exists: true },
              soldAt: { $gte: sixMonthsAgo },
            },
          },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$soldAt' } },
              profit: { $sum: '$netProfit' },
            },
          },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, month: '$_id', profit: 1 } },
        ],
      },
    },
  ]);

  const overview = result.overview[0] ?? { totalInvested: 0, flipCount: 0, holdingCount: 0 };
  const sold = result.sold[0] ?? { totalProfit: 0, avgRoi: 0 };

  res.json({
    success: true,
    data: {
      totalInvested: overview.totalInvested,
      totalProfit: sold.totalProfit,
      avgRoi: sold.avgRoi,
      bestFlip: result.bestFlip[0] ?? null,
      worstFlip: result.worstFlip[0] ?? null,
      flipCount: overview.flipCount,
      holdingCount: overview.holdingCount,
      holdingValue: overview.holdingValue,
      profitByMonth: result.profitByMonth,
      profitByMarketplace: result.profitByMarketplace,
    },
  });
});

module.exports = router;
