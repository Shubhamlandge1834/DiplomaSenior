# Razorpay Payment Integration Setup

## 1. Get Razorpay Credentials

1. Go to [Razorpay Dashboard](https://dashboard.razorpay.com/)
2. Sign up or log in to your account
3. Go to Settings > API Keys
4. Generate API Keys (Test mode for development)
5. Copy your Key ID and Key Secret

## 2. Environment Variables

Create a `.env` file in the root directory with:

```env
# Razorpay Configuration
VITE_RAZORPAY_KEY_ID=rzp_test_your_key_id_here
RAZORPAY_KEY_ID=rzp_test_your_key_id_here
RAZORPAY_KEY_SECRET=your_razorpay_secret_here

# JWT Secret
JWT_SECRET=your_jwt_secret_here

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Server Port
PORT=4000
```

## 3. Test Payment Flow

1. Start the backend server:
   ```bash
   cd server
   npm start
   ```

2. Start the frontend:
   ```bash
   npm run dev
   ```

3. Navigate to the subscription page and test payments

## 4. Payment Plans

- **Starter Plan**: ₹99 - Basic features
- **Pro Counseling Plan**: ₹1,099 - Includes 1-on-1 counseling

## 5. Features Implemented

- ✅ Razorpay payment modal
- ✅ Order creation on backend
- ✅ Payment verification
- ✅ Payment history tracking
- ✅ Secure payment processing
- ✅ User authentication required

## 6. API Endpoints

- `POST /api/payments/create-order` - Create payment order
- `POST /api/payments/verify` - Verify payment
- `GET /api/payments/history` - Get payment history

## 7. Security Notes

- All payments require user authentication
- Payment signatures are verified on the backend
- Sensitive data is stored securely
- Test mode is enabled for development

## 8. Production Deployment

For production:
1. Switch to live mode in Razorpay dashboard
2. Update environment variables with live keys
3. Ensure HTTPS is enabled
4. Update CORS settings if needed
