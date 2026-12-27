const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt'); // change to 'bcryptjs' if your project uses bcryptjs
const nodemailer = require('nodemailer');
const User = require('../models/user');
const ForgotPasswordRequest = require('../models/forgotPassword');
const sequelize = require('../util/database');

// 1. POST /password/forgotpassword
exports.forgotPassword = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      await t.rollback();
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ where: { email: email.trim() }, transaction: t });
    if (!user) {
      await t.rollback();
      return res.status(404).json({ message: 'User with this email does not exist' });
    }

    const id = uuidv4();
    await ForgotPasswordRequest.create(
      {
        id,
        isActive: true,
        UserId: user.id,
      },
      { transaction: t }
    );

    const resetUrl = `http://localhost:3000/password/resetpassword/${id}`;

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
      text: `Click this link to reset your password: ${resetUrl}`,
      html: `
        <h2>Password Reset Request</h2>
        <p>Hello ${user.name},</p>
        <p>Click the link below to reset your password:</p>
        <a href="${resetUrl}">${resetUrl}</a>
        <p>This link can only be used once.</p>
      `,
    });

    await t.commit();
    return res.status(200).json({
      success: true,
      message: 'Password reset link sent to your email!',
    });
  } catch (error) {
    await t.rollback();
    console.error('Forgot Password Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send reset email',
    });
  }
};

// 2. GET /password/resetpassword/:id
exports.resetPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const resetRequest = await ForgotPasswordRequest.findOne({ where: { id } });

    if (!resetRequest || !resetRequest.isActive) {
      return res.status(400).send(`
        <html>
          <body style="font-family: Arial, sans-serif; text-align: center; padding-top: 60px;">
            <h2 style="color: #e53935;">Invalid or Expired Reset Link</h2>
            <p>This password reset link has already been used or does not exist.</p>
          </body>
        </html>
      `);
    }

    return res.status(200).send(`
      <html>
        <head>
          <title>Reset Password</title>
        </head>
        <body style="font-family: Arial, sans-serif; background: #f4f7f8; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0;">
          <form action="/password/updatepassword/${id}" method="POST" style="background: #fff; padding: 28px; border-radius: 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); width: 320px;">
            <h2 style="margin-top: 0; color: #263238;">Reset Password</h2>
            <label for="newpassword" style="display: block; margin-bottom: 6px; font-weight: 600;">New Password</label>
            <input type="password" id="newpassword" name="newpassword" required minlength="6" placeholder="Enter new password" style="width: 100%; padding: 10px; margin-bottom: 16px; border: 1px solid #cfd8dc; border-radius: 6px; box-sizing: border-box;" />
            <button type="submit" style="width: 100%; padding: 10px; background: #26a69a; color: #fff; border: none; border-radius: 6px; font-weight: 600; cursor: pointer;">
              Update Password
            </button>
          </form>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('Reset Password Form Error:', error);
    return res.status(500).send('Something went wrong. Please try again.');
  }
};

// 3. POST /password/updatepassword/:id
exports.updatePassword = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { newpassword } = req.body;

    if (!newpassword || newpassword.trim().length < 6) {
      await t.rollback();
      return res.status(400).send('Password must be at least 6 characters long.');
    }

    const resetRequest = await ForgotPasswordRequest.findOne({ where: { id }, transaction: t });
    if (!resetRequest || !resetRequest.isActive) {
      await t.rollback();
      return res.status(400).send('Reset link is invalid or has already been used.');
    }

    const user = await User.findByPk(resetRequest.UserId, { transaction: t });
    if (!user) {
      await t.rollback();
      return res.status(404).send('User not found.');
    }

    const hashedPassword = await bcrypt.hash(newpassword.trim(), 10);
    await user.update({ password: hashedPassword }, { transaction: t });
    await resetRequest.update({ isActive: false }, { transaction: t });

    await t.commit();
    return res.status(200).send(`
      <html>
        <body style="font-family: Arial, sans-serif; text-align: center; padding-top: 60px;">
          <h2 style="color: #00796b;">Password Updated Successfully!</h2>
          <p>You can now return to the login page and sign in with your new password.</p>
        </body>
      </html>
    `);
  } catch (error) {
    await t.rollback();
    console.error('Update Password Error:', error);
    return res.status(500).send('Failed to update password.');
  }
};