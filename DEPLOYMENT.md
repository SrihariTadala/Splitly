

## Option 1: Deploy to Railway (Recommended - Keep SQLite)

Railway supports persistent storage, making it perfect for SQLite databases.

### Steps:

1. **Push to GitHub** (if not already done):
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push origin main
   ```

2. **Deploy to Railway**:
   - Go to [railway.app](https://railway.app)
   - Sign in with GitHub
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your `moneymanager` repository
   - Railway auto-detects Next.js configuration

3. **Set Environment Variables** in Railway dashboard:
   - `GEMINI_API_KEY`: Your actual Gemini API key
   - `DATABASE_URL`: `file:./dev.db`

4. **Done!** Railway will build and deploy automatically

**Cost**: Free tier with $5/month credit (enough for small projects)

---

## Option 2: Deploy to Vercel (Switch to PostgreSQL)

Vercel is the most popular platform for Next.js but requires a cloud database.

### Steps to Switch to PostgreSQL:

1. **Install PostgreSQL dependencies**:
   ```bash
   npm install pg
   npm uninstall @prisma/client
   npm install @prisma/client
   ```

2. **Update Prisma schema** (`prisma/schema.prisma`):
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

3. **Get a PostgreSQL database**:
   - **Vercel Postgres**: Built-in, easy setup
   - **Neon**: Free tier, serverless Postgres
   - **Supabase**: Free tier with great features

4. **Update DATABASE_URL**:
   - Format: `postgresql://user:password@host:5432/database?sslmode=require`

5. **Run migration**:
   ```bash
   npx prisma migrate dev --name switch_to_postgres
   ```

6. **Deploy to Vercel**:
   ```bash
   npm install -g vercel
   vercel login
   vercel
   ```
   Or push to GitHub and connect in Vercel dashboard

7. **Set environment variables** in Vercel:
   - `DATABASE_URL`: Your PostgreSQL connection string
   - `GEMINI_API_KEY`: Your Gemini API key

---

## Option 3: Render (Also supports persistent storage)

Similar to Railway, Render supports file-based databases.

### Steps:

1. Push code to GitHub
2. Go to [render.com](https://render.com)
3. Create "New Web Service"
4. Connect GitHub repo
5. Configure:
   - **Build Command**: `npm install && npx prisma generate && npm run build`
   - **Start Command**: `npm start`
6. Add environment variables:
   - `GEMINI_API_KEY`
   - `DATABASE_URL`: `file:./dev.db`

**Cost**: Free tier available (apps spin down after inactivity)

---

## Option 4: Docker + VPS (Self-hosted)

For full control, deploy using Docker on a VPS (DigitalOcean, AWS, etc.)

### Dockerfile:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

Then deploy to any VPS provider.

---

## Pre-Deployment Checklist

- [ ] Set `GEMINI_API_KEY` in environment variables
- [ ] Ensure `.env` is in `.gitignore` (it is by default)
- [ ] Database is configured correctly
- [ ] Test build works: `npm run build`
- [ ] All environment variables are set on the platform

---

## Recommended for Beginners

**Railway** is the easiest option because:
- No database migration needed
- Auto-detects Next.js
- One-click deployment
- Free tier available
- Persistent storage built-in

**Vercel** is great if you're willing to switch to PostgreSQL:
- Best Next.js performance
- Global CDN
- Easy GitHub integration
- Free tier generous

---

## Post-Deployment

After deployment:
1. Visit your app URL
2. Add some friends
3. Create a session
4. Upload a test receipt
5. Verify Gemini AI is parsing correctly

## Troubleshooting

**Database not persisting**:
- Make sure you're using Railway/Render (not Vercel with SQLite)

**Gemini API errors**:
- Verify `GEMINI_API_KEY` is set correctly
- Check API key has credits/is active

**Build failures**:
- Ensure Node.js version is 18+
- Check all dependencies are installed
