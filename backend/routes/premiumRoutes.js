const express = require('express');
const premiumController = require('../controllers/premiumController');
const userAuth = require('../middleware/auth');

const router = express.Router();

router.get('/showleaderboard', userAuth.authenticate, premiumController.getUserLeaderboard);

module.exports = router;