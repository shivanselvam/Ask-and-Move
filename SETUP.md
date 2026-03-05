# Ask&Move - Setup Guide

## Overview

Ask&Move has been upgraded to a true Single Page Application (SPA) with Angular routing and integrated with Razorpay payment gateway for real-world payment processing.

## Key Changes

### 1. SPA Architecture
- **Entry Point**: `index.html` - Main SPA file with Angular routing
- **Templates**: All pages converted to Angular templates in `/templates` directory
- **Routing**: Hash-based routing (e.g., `/#/home`, `/#/food`)
- **No Page Reloads**: Smooth transitions between pages

### 2. Payment Integration
- **Gateway**: Razorpay (supports UPI, Cards, Wallets, Net Banking)
- **Backend**: Complete payment API with order creation, verification, and webhooks
- **Security**: Signature verification for all payments

---

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- Razorpay account (free test mode available)

### Step 1: Install Dependencies

```bash
cd backend
npm install
```

This will install all required packages including:
- `razorpay` - Payment gateway SDK
- `express`, `mongoose`, `cors`, etc.

### Step 2: Configure Environment Variables

1. Copy the example environment file:
```bash
cd backend
cp .env.example .env
```

2. Edit `.env` and configure:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/askmove

# Razorpay (Get from https://dashboard.razorpay.com)
RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID
RAZORPAY_KEY_SECRET=YOUR_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET=YOUR_WEBHOOK_SECRET

# Server
PORT=5000
NODE_ENV=development
```

### Step 3: Get Razorpay API Keys

1. Sign up at [https://razorpay.com](https://razorpay.com)
2. Go to **Settings** → **API Keys**
3. Generate **Test Mode** keys
4. Copy `Key ID` and `Key Secret` to `.env`
5. For webhooks: **Settings** → **Webhooks** → Create webhook → Copy secret

### Step 4: Update Frontend Razorpay Key

Edit `app-config.js` (line ~135):

```javascript
key: 'rzp_test_YOUR_KEY_ID', // Replace with your actual Razorpay test key
```

### Step 5: Start the Application

```bash
cd backend
npm start
```

The application will be available at: **http://localhost:5000**

---

## Usage

### Accessing the Application

1. Open browser to `http://localhost:5000`
2. You'll see the login page
3. Demo credentials:
   - **User**: `user1@askmove` / `1234567890`
   - **Driver**: `rider1@askmove` / `1234567890`
   - **Admin**: `admin1@askmove` / `1234567890`

### Testing Payment Flow

1. Navigate to Food → Select Restaurant → Select Food → Select Mode
2. On payment page, click "Pay"
3. Razorpay checkout modal will open
4. Use test payment methods:
   - **UPI**: Any UPI ID (e.g., `success@razorpay`)
   - **Card**: `4111 1111 1111 1111` (CVV: any 3 digits, Expiry: future date)
   - **Net Banking**: Select any bank → Success

### Test Card Numbers

| Card Number | Scenario |
|-------------|----------|
| 4111 1111 1111 1111 | Success |
| 4000 0000 0000 0002 | Declined |
| 5555 5555 5555 4444 | Success (Mastercard) |

---

## Architecture

### Frontend (SPA)
```
index.html              # Main entry point
├── app-config.js       # Angular module, services, controllers
├── shared-utils.js     # Utility functions
├── shared-styles.css   # Shared styles
└── templates/          # Angular templates
    ├── login.html
    ├── home.html
    ├── food.html
    ├── payment.html
    └── ...
```

### Backend (API)
```
backend/
├── server.js                    # Express server
├── routes/
│   ├── auth.js                  # Authentication routes
│   └── payment.js               # Payment routes
├── services/
│   └── paymentService.js        # Razorpay integration
├── models/
│   ├── User.js
│   ├── Payment.js               # Payment transactions
│   └── ...
└── .env                         # Configuration
```

---

## API Endpoints

### Payment APIs

#### Create Order
```
POST /api/payment/create-order
Body: { amount: 45800, currency: "INR" }
Response: { id, amount, currency, receipt }
```

#### Verify Payment
```
POST /api/payment/verify
Body: {
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature
}
Response: { verified: true, status }
```

#### Webhook
```
POST /api/payment/webhook
Headers: { x-razorpay-signature }
Body: Razorpay webhook payload
```

---

## Troubleshooting

### Payment Gateway Issues

**Problem**: "Failed to initialize payment"
- **Solution**: Check if Razorpay keys are correctly set in `.env` and `app-config.js`

**Problem**: "Payment verification failed"
- **Solution**: Ensure `RAZORPAY_KEY_SECRET` matches the key used to create the order

### SPA Routing Issues

**Problem**: Page refreshes on navigation
- **Solution**: Ensure you're using `ng-click` with `$location.path()`, not `onclick` with `window.location.href`

**Problem**: 404 on page refresh
- **Solution**: Server is configured to serve `index.html` for all routes. Ensure backend is running.

### Database Issues

**Problem**: "MongoDB connection error"
- **Solution**: Ensure MongoDB is running locally or update `MONGODB_URI` to point to Atlas

---

## Security Notes

### Production Checklist

- [ ] Replace test Razorpay keys with live keys
- [ ] Enable HTTPS
- [ ] Set `NODE_ENV=production`
- [ ] Configure proper CORS origins
- [ ] Add rate limiting
- [ ] Implement authentication middleware for payment routes
- [ ] Set up webhook signature verification
- [ ] Enable MongoDB authentication

---

## Features

### Implemented
✅ Single Page Application with Angular routing  
✅ Razorpay payment integration  
✅ UPI, Card, Wallet, Net Banking support  
✅ Payment verification and webhooks  
✅ Order tracking  
✅ Admin dashboard  
✅ Driver interface  
✅ Food ordering  
✅ Taxi booking  
✅ Product shopping  
✅ SOS feature  

### Payment Methods Supported
- 💳 Credit/Debit Cards (Visa, Mastercard, RuPay)
- 📱 UPI (PhonePe, GPay, Paytm, etc.)
- 💰 Wallets (Paytm, PhonePe, Amazon Pay, etc.)
- 🏦 Net Banking (All major banks)

---

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review Razorpay documentation: https://razorpay.com/docs/
3. Check browser console for errors
4. Review backend logs

---

## Next Steps

1. **Customize UI**: Update colors, fonts, and styles in `shared-styles.css`
2. **Add Features**: Extend order types, add notifications, etc.
3. **Deploy**: Deploy to production server (Heroku, AWS, etc.)
4. **Go Live**: Switch to Razorpay live keys after testing

---

**Version**: 2.0  
**Last Updated**: February 15, 2026
