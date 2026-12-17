const express = require('express');
const cors = require('cors');
require('dotenv').config();

const sequelize = require('./util/database');
const userRoutes = require('./routes/userRoutes');
const expenseRoutes = require('./routes/expenseRoutes');

const User = require('./models/user');
const Expense = require('./models/expense');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/user', userRoutes);
app.use('/expense', expenseRoutes);

const PORT = process.env.PORT || 3000;

// One User can have many Expenses
User.hasMany(Expense);
Expense.belongsTo(User);

sequelize
  .sync({ alter: true })
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => console.error('Database sync failed:', err));