const express = require('express');
const passwordController = require('../controllers/passwordController');

const router = express.Router();

router.post('/forgotpassword', passwordController.forgotPassword);
router.get('/resetpassword/:id', passwordController.resetPassword);
router.post('/updatepassword/:id', passwordController.updatePassword);

module.exports = router;