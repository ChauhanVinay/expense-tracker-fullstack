const nodemailer = require('nodemailer');
const User = require('../models/user');

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ where: { email: email.trim() } });
    if (!user) {
      return res.status(404).json({ message: 'User with this email does not exist' });
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Day-to-Day Expenses" <${process.env.GMAIL_USER}>`,
      to: email.trim(),
      subject: 'Reset Your Password - Day-to-Day Expenses',
      text: 'This is a dummy email for your password reset request.',
      html: `
        <h2>Password Reset Request</h2>
        <p>Hello ${user.name},</p>
        <p>We received a request to reset your password. This is a dummy email confirming your mailing service works!</p>
      `,
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset email sent successfully!',
    });
  } catch (error) {
    console.error('Forgot Password Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send reset email',
    });
  }
};