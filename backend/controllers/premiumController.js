const User = require('../models/user');
const Expense = require('../models/expense');
const sequelize = require('../util/database');

exports.getUserLeaderboard = async (req, res) => {
  try {
    // Optional security check: only allow premium users
    if (!req.user.isPremiumUser) {
      return res.status(403).json({ message: 'Buy premium membership to view leaderboard' });
    }

    const leaderboard = await User.findAll({
      attributes: [
        'id',
        'name',
        [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('Expenses.amount')), 0), 'total_cost'],
      ],
      include: [
        {
          model: Expense,
          attributes: [],
        },
      ],
      group: ['User.id'],
      order: [[sequelize.literal('total_cost'), 'DESC']],
      raw: true,
      subQuery: false,
    });

    return res.status(200).json(leaderboard);
  } catch (error) {
    console.error('Leaderboard Error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};