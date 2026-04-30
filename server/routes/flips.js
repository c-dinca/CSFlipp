const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const Flip = require('../models/Flip');

router.use(authGuard);

router.get('/', async (req, res) => {
  const flips = await Flip.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json({ success: true, data: flips });
});

router.post('/', async (req, res) => {
  const flip = await Flip.create({ ...req.body, userId: req.user.id });
  res.status(201).json({ success: true, data: flip });
});

router.put('/:id', async (req, res) => {
  const flip = await Flip.findOne({ _id: req.params.id, userId: req.user.id });
  if (!flip) {
    return res.status(404).json({ success: false, message: 'Flip not found' });
  }

  Object.assign(flip, req.body);
  await flip.save();

  res.json({ success: true, data: flip });
});

router.delete('/:id', async (req, res) => {
  const flip = await Flip.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  if (!flip) {
    return res.status(404).json({ success: false, message: 'Flip not found' });
  }

  res.json({ success: true, message: 'Flip deleted' });
});

module.exports = router;
