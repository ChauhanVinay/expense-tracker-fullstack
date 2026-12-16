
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

exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if(!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // 1. Check whether user with email exists
    const user = await User.findOne({where: { email } });

    if(!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // 2. Match password
    if(user.password !== password) {
     return res.status(401).json({ message: 'User not authorized' });
    }

    //3. Password matches
    return res.status(200).json({
      message: 'User login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Login Error:', error);
  return res.status(500).json({ message: 'Internal server error' });
  }
};