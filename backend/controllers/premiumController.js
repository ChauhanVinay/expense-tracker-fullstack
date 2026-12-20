const User = require('../models/user');

exports.getUserLeaderboard = async (req, res) => {
  try {
    if (!req.user.isPremiumUser) {
      return res.status(403).json({ message: 'Buy premium membership to view leaderboard' });
    }

    const leaderboard = await User.findAll({
      attributes: ['id', 'name', 'totalExpense'],
      order: [['totalExpense', 'DESC']],
      raw: true,
    });

    return res.status(200).json(leaderboard);
  } catch (error) {
    console.error('Leaderboard Error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};