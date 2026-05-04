# Deployment Guide

## Overview
This guide explains how to deploy the Life Sport application to production:
- **Frontend**: Vercel (already deployed)
- **Backend**: Railway (to be deployed)

## Backend Deployment to Railway

### Prerequisites
1. GitHub repository with the code
2. Railway account (free tier available)
3. MongoDB Atlas account (free tier available)
4. Twilio account (for SMS alerts - optional)

### Step 1: Push Code to GitHub
```bash
git add .
git commit -m "Add Railway deployment configuration"
git push origin main
```

### Step 2: Deploy to Railway via Dashboard

1. Go to [railway.app](https://railway.app)
2. Click "New Project"
3. Select "Deploy from GitHub repo"
4. Connect your GitHub repository: `Mosalah4351/life-sport`
5. Railway will detect the `railway.json` file automatically
6. Click "Deploy"

### Step 3: Configure Environment Variables

In the Railway dashboard, go to your service → Variables and add these variables:

**Required:**
```
NODE_ENV=production
PORT=3001
HOST=0.0.0.0
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/lifesport
JWT_SECRET=<your-32-char-secret-key>
FRONTEND_URL=https://life-sport-k09j9ty8t-mosalah4351s-projects.vercel.app
CRON_ENABLED=true
```

**Optional (for SMS alerts):**
```
TWILIO_ACCOUNT_SID=<your-twilio-sid>
TWILIO_AUTH_TOKEN=<your-twilio-token>
TWILIO_PHONE_NUMBER=<your-twilio-phone-number>
```

### Step 4: Get Your Railway Backend URL

After deployment, Railway will provide a URL like:
```
https://your-project-name.up.railway.app
```

You can find this in the Railway dashboard under your service → Settings → Domains.

### Step 5: Update Vercel Frontend

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your "life-sport" project
3. Go to Settings → Environment Variables
4. Update `VITE_API_URL` to your Railway backend URL:
   ```
   https://your-project-name.up.railway.app
   ```
5. Redeploy the frontend (Vercel will auto-deploy on push)

### Step 6: Update Backend CORS

Update `server/src/app.js` to allow the new Railway URL:

```javascript
const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL,
  'https://your-project-name.up.railway.app', // Add this
  // ... other origins
].filter(Boolean);
```

Commit and push this change, then Railway will auto-redeploy.

## Testing the Deployment

1. Visit your Vercel frontend URL
2. Try logging in with test credentials
3. Verify that API calls work (check browser console for errors)
4. Test real-time features (alerts, Socket.IO)
5. Verify cron jobs are running (check Render logs)

## MongoDB Atlas Setup

If you don't have MongoDB Atlas:

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster (M0 tier)
3. Create a database user
4. Whitelist IP addresses (use 0.0.0.0/0 for Render)
5. Get your connection string

## Troubleshooting

### Backend won't start
- Check Railway logs for errors
- Verify MONGODB_URI is correct
- Ensure PORT is set correctly (Railway uses dynamic ports)

### CORS errors
- Verify FRONTEND_URL matches your Vercel URL exactly
- Check that the Railway URL is in ALLOWED_ORIGINS

### Socket.IO connection issues
- Ensure Socket.IO CORS matches Express CORS
- Check that JWT_SECRET is set correctly

### Cron jobs not running
- Verify CRON_ENABLED=true
- Check Railway logs for cron errors

## Cost Summary

- **Vercel (Frontend)**: Free tier (Hobby plan)
- **Railway (Backend)**: Free tier ($5 free credit/month, sufficient for small apps)
- **MongoDB Atlas**: Free tier (512MB storage)
- **Twilio**: Pay as you go (trial credits available)

**Total**: $0/month for basic usage (Railway free tier covers small apps)

## Scaling

When you need to scale:
- Upgrade Railway plan for more CPU/RAM
- Upgrade MongoDB Atlas tier
- Add Redis for session management
- Consider CDN for static assets
