const User = require('../models/user');

exports.signupUser = async (req, res) => {
    try {
      const { name, email, password } = req.body;

      if(!name || !email || !password) {
        return res.status(400).json({ message: 'All fields are required' });
      }

      //Check if user already exists
      const existingUser = await User.findOne({where: {email } });
      if(existingUser) {
     return res.status(409).json({ message: 'User already exists' });
      }

      //Create and save new user in DB
      const newUser = await User.create({ name, email, password });

      return res.status(201).json({
        message: 'Successfully created new user',
        user: {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
        },
      });
    } catch (error) {
        console.error('Signup Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};