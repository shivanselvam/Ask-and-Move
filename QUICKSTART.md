# Ask&Move - Quick Start Guide

## 🚀 Getting Started in 5 Minutes

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Get Razorpay Keys (Free Test Mode)
1. Visit: https://razorpay.com
2. Sign up (free)
3. Go to: **Settings** → **API Keys** → **Generate Test Key**
4. Copy your `Key ID` and `Key Secret`

### 3. Configure Environment
```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_HERE
RAZORPAY_KEY_SECRET=YOUR_SECRET_HERE
```

### 4. Update Frontend Key
Edit `app-config.js` (line ~135):
```javascript
key: 'rzp_test_YOUR_KEY_HERE', // Your Razorpay Key ID
```

### 5. Start Application
```bash
cd backend
npm start
```

Open: **http://localhost:5000**

---

## 🔑 Demo Login Credentials

| Role | Username | Password |
|------|----------|----------|
| User | user1@askmove | 1234567890 |
| Driver | rider1@askmove | 1234567890 |
| Admin | admin1@askmove | 1234567890 |

---

## 💳 Test Payment

### Test Card Numbers
- **Success**: `4111 1111 1111 1111`
- **Declined**: `4000 0000 0000 0002`
- CVV: Any 3 digits
- Expiry: Any future date

### Test UPI
- Use: `success@razorpay`

---

## ✅ What's New

### SPA Features
- ✨ No page reloads
- ⚡ Instant navigation
- 🔄 Browser back/forward works
- 📱 Smooth animations

### Payment Features
- 💳 Real payment gateway (Razorpay)
- 📱 UPI support (PhonePe, GPay, etc.)
- 💰 Cards, Wallets, Net Banking
- 🔒 Secure signature verification

---

## 📁 Key Files

| File | Purpose |
|------|---------|
| `index.html` | SPA entry point |
| `app-config.js` | Angular config & controllers |
| `backend/routes/payment.js` | Payment API |
| `backend/services/paymentService.js` | Razorpay integration |
| `SETUP.md` | Detailed setup guide |

---

## 🐛 Troubleshooting

**Payment fails?**
→ Check Razorpay keys in `.env` and `app-config.js`

**Page not loading?**
→ Ensure backend is running on port 5000

**Database error?**
→ Start MongoDB: `mongod`

---

## 📖 Full Documentation

See [SETUP.md](file:///c:/Users/appas/OneDrive/Documents/project/Ask&Move_M1/SETUP.md) for complete guide.

---

**Need Help?** Check the walkthrough artifact for detailed implementation info.
