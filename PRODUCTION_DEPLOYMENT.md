# Production Deployment Guide

## 🔒 Security Configuration

### Environment Variables (Required for Production)

Create a `.env` file in the server directory with these variables:

```env
# Production Environment
NODE_ENV=production

# JWT Configuration (REQUIRED - Generate a secure 64+ character secret)
JWT_SECRET=your-super-secure-jwt-secret-here-minimum-64-characters

# Razorpay Configuration (REQUIRED - Use live keys)
RAZORPAY_KEY_ID=your_live_razorpay_key_id
RAZORPAY_KEY_SECRET=your_live_razorpay_secret

# Frontend URL (REQUIRED - Your production domain)
FRONTEND_URL=https://yourdomain.com

# Cookie Domain (for production)
COOKIE_DOMAIN=.yourdomain.com

# Server Configuration
PORT=4000
```

### Security Features Implemented

✅ **Input Validation & Sanitization**
- Email format validation
- Strong password requirements (8-128 chars, uppercase, lowercase, number, special char)
- Mobile number validation
- Input sanitization to prevent XSS

✅ **Rate Limiting**
- General API: 100 requests per 15 minutes per IP
- Auth endpoints: 5 requests per 15 minutes per IP

✅ **Security Headers**
- Helmet.js for security headers
- Content Security Policy (CSP)
- XSS Protection
- Clickjacking Protection

✅ **Secure Cookies**
- HttpOnly cookies (prevents XSS)
- Secure flag for HTTPS
- SameSite=strict
- Proper domain configuration

✅ **JWT Security**
- Secure token generation
- Issuer and audience validation
- Token expiration (7 days)
- Secure secret management

✅ **CORS Configuration**
- Restricted to allowed origins only
- Credentials support
- Production vs development settings

## 🚀 Deployment Steps

### 1. Server Setup

```bash
# Install dependencies
cd server
npm install

# Set environment variables
cp .env.example .env
# Edit .env with your production values

# Start server
npm start
```

### 2. Frontend Setup

```bash
# Install dependencies
npm install

# Build for production
npm run build

# Serve static files
npm run preview
```

### 3. Database Security

- SQLite database is automatically created
- Ensure proper file permissions (600)
- Regular backups recommended
- Consider migration to PostgreSQL for production

### 4. Reverse Proxy (Nginx)

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Frontend
    location / {
        root /path/to/dist;
        try_files $uri $uri/ /index.html;
    }

    # API
    location /api {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 5. SSL Certificate

- Use Let's Encrypt for free SSL
- Or purchase from a trusted CA
- Ensure HTTPS is enforced

## 🔍 Security Checklist

- [ ] Environment variables set correctly
- [ ] JWT secret is secure (64+ characters)
- [ ] Razorpay live keys configured
- [ ] HTTPS enabled
- [ ] CORS origins configured
- [ ] Rate limiting active
- [ ] Security headers present
- [ ] Database permissions secure
- [ ] Regular backups scheduled
- [ ] Monitoring and logging setup

## 🛡️ Additional Security Measures

### 1. Database Security
```bash
# Set proper permissions
chmod 600 server/data.sqlite
chown www-data:www-data server/data.sqlite
```

### 2. Process Management
```bash
# Use PM2 for process management
npm install -g pm2
pm2 start server/index.js --name "diploma-api"
pm2 startup
pm2 save
```

### 3. Monitoring
- Set up application monitoring
- Log security events
- Monitor failed login attempts
- Track API usage patterns

### 4. Regular Updates
- Keep dependencies updated
- Monitor security advisories
- Regular security audits

## 🚨 Security Vulnerabilities Fixed

1. **SQL Injection**: Parameterized queries used
2. **XSS**: Input sanitization and CSP headers
3. **CSRF**: SameSite cookies and CORS
4. **Brute Force**: Rate limiting on auth endpoints
5. **Session Hijacking**: Secure cookies and JWT
6. **Information Disclosure**: Proper error handling
7. **Insecure Direct Object References**: User ID validation

## 📊 Performance Optimizations

- Rate limiting prevents abuse
- Input validation reduces server load
- Caching headers for static assets
- Database query optimization
- Connection pooling (if using PostgreSQL)

## 🔧 Troubleshooting

### Common Issues:

1. **CORS Errors**: Check allowed origins in CORS config
2. **Cookie Issues**: Verify domain and secure settings
3. **JWT Errors**: Check secret and token format
4. **Rate Limiting**: Adjust limits based on usage
5. **Database Lock**: Check file permissions

### Logs to Monitor:
- Authentication failures
- Rate limit hits
- Database errors
- Payment processing errors
- CORS violations

Your application is now production-ready with comprehensive security measures!

