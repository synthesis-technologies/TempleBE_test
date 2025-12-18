const nodemailer = require('nodemailer');
const config = require('../config');

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: config.EMAIL_HOST,
    port: config.EMAIL_PORT,
    secure: false, // true for 465, false for other ports
    auth: {
      user: config.EMAIL_USERNAME,
      pass: config.EMAIL_PASSWORD,
    },
  });
};

// Send email
const sendEmail = async (options) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: config.EMAIL_FROM,
      to: options.email,
      subject: options.subject,
      text: options.message,
      html: options.html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent: ', info.messageId);
    return info;
  } catch (error) {
    console.error('Email sending error:', error);
    throw error;
  }
};

// Send welcome email
const sendWelcomeEmail = async (user) => {
  const message = `
    Welcome to Temple Directory!
    
    Hello ${user.firstName},
    
    Thank you for registering with Temple Directory. We're excited to have you join our community.
    
    Your account details:
    - Name: ${user.firstName} ${user.lastName}
    - Email: ${user.email}
    - Location: ${user.location}
    
    You can now start exploring temples and planning your spiritual journeys.
    
    Best regards,
    Temple Directory Team
  `;

  const htmlMessage = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #ff6b35;">Welcome to Temple Directory!</h2>
      <p>Hello ${user.firstName},</p>
      <p>Thank you for registering with Temple Directory. We're excited to have you join our community.</p>
      
      <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
        <h3>Your account details:</h3>
        <ul>
          <li><strong>Name:</strong> ${user.firstName} ${user.lastName}</li>
          <li><strong>Email:</strong> ${user.email}</li>
          <li><strong>Location:</strong> ${user.location}</li>
        </ul>
      </div>
      
      <p>You can now start exploring temples and planning your spiritual journeys.</p>
      <p>Best regards,<br>Temple Directory Team</p>
    </div>
  `;

  await sendEmail({
    email: user.email,
    subject: 'Welcome to Temple Directory',
    message,
    html: htmlMessage,
  });
};

// Send password reset email
const sendPasswordResetEmail = async (user, resetToken) => {
  const resetURL = `${config.CORS_ORIGIN}/reset-password/${resetToken}`;
  
  const message = `
    You requested a password reset for your Temple Directory account.
    
    Please click the link below to reset your password:
    ${resetURL}
    
    This link will expire in 10 minutes.
    
    If you didn't request this, please ignore this email.
    
    Best regards,
    Temple Directory Team
  `;

  const htmlMessage = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #ff6b35;">Password Reset Request</h2>
      <p>Hello ${user.firstName},</p>
      <p>You requested a password reset for your Temple Directory account.</p>
      
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetURL}" 
           style="background-color: #ff6b35; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
          Reset Password
        </a>
      </div>
      
      <p style="color: #666; font-size: 14px;">
        This link will expire in 10 minutes.<br>
        If you didn't request this, please ignore this email.
      </p>
      
      <p>Best regards,<br>Temple Directory Team</p>
    </div>
  `;

  await sendEmail({
    email: user.email,
    subject: 'Password Reset Request',
    message,
    html: htmlMessage,
  });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
};
