const Expense = require('../models/expense');

exports.addExpense = async (req, res) => {
  try {
    const { amount, description, category } = req.body;

    if (!amount || !description || !category) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const expense = await Expense.create({
      amount,
      description,
      category,
      UserId: req.user.id,
    });

    return res.status(201).json({ newExpense: expense });
  } catch (error) {
    console.error('Add Expense Error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.findAll({
        where: { UserId: req.user.id },
    });
    return res.status(200).json({ expenses });
  } catch (error) {
    console.error('Get Expenses Error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.deleteExpense = async (req, res) => {
  try {
    const expenseId = req.params.id;
    const deletedCount = await Expense.destroy({
         where: {
             id: expenseId,
             UserId: req.user.id,
            },
         });

    if (!deletedCount) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    return res.status(200).json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Delete Expense Error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};