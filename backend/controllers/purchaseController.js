const { Cashfree, CFEnvironment } = require('cashfree-pg');
const Order = require('../models/order');
const sequelize = require('../util/database');
const jwt = require('jsonwebtoken');

function generateAccessToken(id, name, isPremiumUser) {
  return jwt.sign({ UserId: id, name, isPremiumUser }, process.env.JWT_SECRET);
}

const cashfree = new Cashfree(
  CFEnvironment.SANDBOX,
  process.env.CASHFREE_APP_ID,
  process.env.CASHFREE_SECRET_KEY
);

exports.createOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const orderId = `ORDER_${Date.now()}_${req.user.id}`;
    const request = {
      order_amount: 100.0,
      order_currency: 'INR',
      order_id: orderId,
      customer_details: {
        customer_id: String(req.user.id),
        customer_name: req.user.name || 'User',
        customer_email: req.user.email,
        customer_phone: '9999999999',
      },
      order_meta: {
        return_url: `http://localhost:5500/frontend/expense.html?order_id=${orderId}`,
      },
    };

    const response = await cashfree.PGCreateOrder(request);
    const paymentSessionId = response.data.payment_session_id;

    await Order.create(
      {
        orderId,
        paymentSessionId,
        status: 'PENDING',
        UserId: req.user.id,
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json({
      orderId,
      paymentSessionId,
    });
  } catch (err) {
    await t.rollback();
    console.error('Create Order Error:', err.response?.data || err);
    return res.status(500).json({ message: 'Failed to create Cashfree order' });
  }
};

exports.updateTransactionStatus = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { orderId } = req.body;
    const order = await Order.findOne({
      where: { orderId, UserId: req.user.id },
      transaction: t,
    });

    if (!order) {
      await t.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    // Latest Cashfree update: pass ONLY orderId (no date string)
    const response = await cashfree.PGOrderFetchPayments(orderId);
    const payments = response.data || [];

    const isSuccess = payments.some((p) => p.payment_status === 'SUCCESS');

    if (isSuccess) {
      await order.update({ status: 'SUCCESSFUL' }, { transaction: t });
      await req.user.update({ isPremiumUser: true }, { transaction: t });
      await t.commit();

      return res.status(200).json({
        success: true,
        message: 'Transaction successful',
        token: generateAccessToken(req.user.id, req.user.name, true),
      });
    } else {
      await order.update({ status: 'FAILED' }, { transaction: t });
      await t.commit();

      return res.status(200).json({
        success: false,
        message: 'TRANSACTION FAILED',
      });
    }
  } catch (err) {
    await t.rollback();
    console.error('Verify Payment Error:', err.response?.data || err);
    return res.status(500).json({ message: 'Error verifying payment' });
  }
};