const Expense = require('../models/expense');
const sequelize = require('../util/database');

exports.addExpense = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { amount, description, category, note } = req.body;

    if (!amount || !description || !category) {
      await t.rollback();
      return res.status(400).json({ message: 'All fields are required' });
    }

    const expense = await Expense.create(
      {
        amount,
        description,
        category,
        note: note || null,
        UserId: req.user.id,
      },
      { transaction: t }
    );

    const updatedTotal = Number(req.user.totalExpense || 0) + Number(amount);
    await req.user.update({ totalExpense: updatedTotal }, { transaction: t });

    await t.commit();
    return res.status(201).json({ newExpense: expense });
  } catch (error) {
    await t.rollback();
    console.error('Add Expense Error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.getExpenses = async (req, res) => {
  try {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
 const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
   
 const totalItems = await Expense.count({
  where: { UserId: req.user.id },
 });

    const expenses = await Expense.findAll({
      where: { UserId: req.user.id },
      offset: (page - 1) * limit,
      limit,
      order: [['createdAt', 'DESC']],
    });

const lastPage = Math.max(1, Math.ceil(totalItems / limit));

    return res.status(200).json({ 
      expenses,
      currentPage: page,
      hasNextPage: limit * page < totalItems,
      nextPage: page + 1,
      hasPreviousPage: page > 1,
      previousPage: page - 1,
      lastPage,
      totalItems,
     });
  } catch (error) {
    console.error('Get Expenses Error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.deleteExpense = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const expenseId = req.params.id;
    const expense = await Expense.findOne({
      where: {
        id: expenseId,
        UserId: req.user.id,
      },
      transaction: t,
    });

    if (!expense) {
      await t.rollback();
      return res.status(404).json({
        message: 'Expense not found or does not belong to user',
      });
    }

    const updatedTotal = Math.max(0, Number(req.user.totalExpense || 0) - Number(expense.amount));
    await expense.destroy({ transaction: t });
    await req.user.update({ totalExpense: updatedTotal }, { transaction: t });

    await t.commit();
    return res.status(200).json({ message: 'Expense deleted successfully' });
  } catch (error) {
    await t.rollback();
    console.error('Delete Expense Error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};