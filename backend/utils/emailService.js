const nodemailer = require('nodemailer');

// Create reusable transporter
let transporter = null;

const initializeEmailService = () => {
  // Check if email is configured
  if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('Warning: Email service not configured. Email notifications will not be sent.');
    return false;
  }

  try {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    console.log('Email service initialized successfully');
    return true;
  } catch (error) {
    console.error('Failed to initialize email service:', error);
    return false;
  }
};

// Initialize on module load
const emailConfigured = initializeEmailService();

const sendReceiptEmail = async (order, product, receiptHtml) => {
  if (!emailConfigured || !transporter) {
    console.warn('Email service not configured. Skipping email send.');
    return { success: false, error: 'Email service not configured' };
  }

  if (!order.customerEmail) {
    console.warn('No customer email provided. Skipping email send.');
    return { success: false, error: 'No customer email provided' };
  }

  try {
    const mailOptions = {
      from: `"${process.env.EMAIL_FROM_NAME || 'QR Master'}" <${process.env.EMAIL_USER}>`,
      to: order.customerEmail,
      subject: `Receipt for Order ${order.orderId}`,
      html: receiptHtml,
      text: `Thank you for your purchase!\n\nOrder ID: ${order.orderId}\nProduct: ${product.name}\nAmount: ${order.currency} $${order.amount.toFixed(2)}\n\nPayment Status: ${order.paymentStatus}\n\nThank you for shopping with QR Master!`
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Receipt email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending receipt email:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendReceiptEmail,
  emailConfigured
};

