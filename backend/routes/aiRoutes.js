const express = require('express');
const aiController = require('../controllers/aiController');
const userAuth = require('../middleware/auth');

const router = express.Router();

router.post('/suggest-category', userAuth.authenticate, aiController.suggestCategory);
router.get('/insights', userAuth.authenticate, aiController.getSpendingInsights);

module.exports = router;