const generateReceiptHTML = (order, product) => {
  const orderDate = new Date(order.createdAt).toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Receipt - Order ${order.orderId}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f5f5;
    }
    .receipt-container {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 30px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #0070f3;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .header h1 {
      color: #0070f3;
      margin: 0;
      font-size: 28px;
    }
    .header p {
      color: #666;
      margin: 5px 0 0 0;
      font-size: 14px;
    }
    .receipt-info {
      margin-bottom: 30px;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid #eee;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .info-label {
      font-weight: 600;
      color: #666;
    }
    .info-value {
      color: #333;
      text-align: right;
    }
    .product-section {
      background-color: #f9f9f9;
      padding: 20px;
      border-radius: 6px;
      margin-bottom: 30px;
    }
    .product-name {
      font-size: 20px;
      font-weight: 600;
      color: #333;
      margin-bottom: 10px;
    }
    .product-details {
      color: #666;
      font-size: 14px;
      margin-bottom: 15px;
    }
    .amount-section {
      background-color: #f0f7ff;
      padding: 20px;
      border-radius: 6px;
      border-left: 4px solid #0070f3;
    }
    .amount-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
    }
    .amount-row.total {
      font-size: 24px;
      font-weight: 700;
      color: #0070f3;
      margin-top: 15px;
      padding-top: 15px;
      border-top: 2px solid #0070f3;
    }
    .status-badge {
      display: inline-block;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .status-completed {
      background-color: #d4edda;
      color: #155724;
    }
    .status-pending {
      background-color: #fff3cd;
      color: #856404;
    }
    .footer {
      text-align: center;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #eee;
      color: #666;
      font-size: 12px;
    }
    .footer a {
      color: #0070f3;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="receipt-container">
    <div class="header">
      <h1>QR Master</h1>
      <p>Digital Receipt</p>
    </div>

    <div class="receipt-info">
      <div class="info-row">
        <span class="info-label">Order ID:</span>
        <span class="info-value"><strong>${order.orderId}</strong></span>
      </div>
      <div class="info-row">
        <span class="info-label">Date:</span>
        <span class="info-value">${orderDate}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Payment Method:</span>
        <span class="info-value">${order.paymentProvider.toUpperCase()}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Status:</span>
        <span class="info-value">
          <span class="status-badge status-${order.paymentStatus}">${order.paymentStatus}</span>
        </span>
      </div>
    </div>

    <div class="product-section">
      <div class="product-name">${product.name || order.productName}</div>
      ${product.description ? `<div class="product-details">${product.description}</div>` : ''}
    </div>

    <div class="amount-section">
      <div class="amount-row">
        <span>Subtotal:</span>
        <span>${order.currency} $${order.amount.toFixed(2)}</span>
      </div>
      <div class="amount-row">
        <span>Tax:</span>
        <span>${order.currency} $0.00</span>
      </div>
      <div class="amount-row total">
        <span>Total:</span>
        <span>${order.currency} $${order.amount.toFixed(2)}</span>
      </div>
    </div>

    <div class="footer">
      <p>Thank you for your purchase!</p>
      <p>This is a digital receipt. Please keep this for your records.</p>
      <p>If you have any questions, please contact our support team.</p>
    </div>
  </div>
</body>
</html>
  `;
};

const generateReceiptText = (order, product) => {
  const orderDate = new Date(order.createdAt).toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return `
QR MASTER - DIGITAL RECEIPT

Order ID: ${order.orderId}
Date: ${orderDate}
Payment Method: ${order.paymentProvider.toUpperCase()}
Status: ${order.paymentStatus.toUpperCase()}

Product: ${product.name || order.productName}
${product.description ? `Description: ${product.description}` : ''}

Amount: ${order.currency} $${order.amount.toFixed(2)}

Thank you for your purchase!
This is a digital receipt. Please keep this for your records.
  `.trim();
};

module.exports = {
  generateReceiptHTML,
  generateReceiptText
};

