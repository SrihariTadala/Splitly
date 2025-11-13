# Clerk Authentication & Multi-User Architecture Plan

## Current State
- **Database**: SQLite (local file-based)
- **Data Scope**: Shared across all local users
- **Authentication**: None
- **Storage**: All data stored in `/prisma/dev.db`

## Your Question: Where Should User Data Be Stored?

You have two main options for multi-user support:

---

## Option 1: Cloud Database (Recommended for Multi-User)

### Overview
Each user has their own account, and all data is stored in a cloud database (PostgreSQL). Users can access their data from any device.

### Architecture
```
User → Clerk Auth → Next.js API → PostgreSQL (Cloud) → User's Data
```

### Pros
✅ **Access from anywhere** - Login from any device
✅ **Data persistence** - Never lose data
✅ **Multi-device sync** - Phone, tablet, computer all synced
✅ **Sharing capabilities** - Can share sessions with other users
✅ **Scalable** - Works for 1 user or 1 million users
✅ **Backup** - Cloud provider handles backups

### Cons
❌ Requires internet connection
❌ Monthly database costs (though free tiers exist)
❌ Migration from SQLite to PostgreSQL needed

### Database Schema Changes Needed
```prisma
model User {
  id        String   @id // Clerk user ID
  email     String   @unique
  name      String
  createdAt DateTime @default(now())

  friends   Friend[]
  sessions  Session[]
}

model Friend {
  userId    String  // Link to user
  user      User    @relation(fields: [userId], references: [id])
  // ... rest of fields
}

model Session {
  userId    String  // Link to user
  user      User    @relation(fields: [userId], references: [id])
  // ... rest of fields
}
```

### Recommended Setup
1. **Auth**: Clerk (handles login, signup, user management)
2. **Database**:
   - **Neon** (Serverless PostgreSQL, generous free tier)
   - **Supabase** (PostgreSQL + extras, great free tier)
   - **PlanetScale** (MySQL, good free tier)
3. **Deployment**: Vercel (integrates perfectly with Next.js)

### Cost
- **Clerk**: Free for up to 10,000 users
- **Neon/Supabase**: Free tier sufficient for personal use
- **Vercel**: Free tier for hobby projects
- **Total**: $0/month for small-scale use

---

## Option 2: Local Storage Per User (Browser-Based)

### Overview
Each user's data stored in their browser's local storage or IndexedDB. No server needed.

### Architecture
```
User → Browser Local Storage → User's Data (on their device only)
```

### Pros
✅ No server costs
✅ Works offline
✅ Fast (no network calls)
✅ Privacy (data never leaves device)

### Cons
❌ Data lost if browser cache cleared
❌ Can't access from other devices
❌ Can't share with other users easily
❌ Limited storage space
❌ No multi-device sync

### When to Use
- Single-user, single-device scenarios
- Offline-first apps
- Privacy-critical applications
- Prototyping/testing

---

## Recommended Approach: Cloud with Clerk Auth

### Why This Is Best for Your App

1. **Splitwise-like functionality** - Users need to share sessions with friends
2. **Multi-device access** - Check splits from phone, tablet, or computer
3. **Data persistence** - Receipts and history saved forever
4. **Collaboration** - Multiple users can participate in same session

### Implementation Steps

#### 1. Install Clerk
```bash
npm install @clerk/nextjs
```

#### 2. Setup Clerk Middleware
Create `middleware.ts`:
```typescript
import { clerkMiddleware } from '@clerk/nextjs/server'

export default clerkMiddleware()

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
```

#### 3. Wrap App in Clerk Provider
Update `app/layout.tsx`:
```typescript
import { ClerkProvider } from '@clerk/nextjs'

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
      <html>
        <body>{children}</body>
      </html>
    </ClerkProvider>
  )
}
```

#### 4. Add Sign In/Sign Up Pages
```bash
mkdir -p app/sign-in app/sign-up
```

#### 5. Protect Routes
```typescript
import { auth } from '@clerk/nextjs/server'

export default async function SessionPage() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  // ... rest of page
}
```

#### 6. Migrate to PostgreSQL

**Update `prisma/schema.prisma`:**
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id // Clerk user ID
  email     String   @unique
  name      String?
  createdAt DateTime @default(now())

  friends   Friend[]
  sessions  Session[]
}

model Friend {
  id        Int      @id @default(autoincrement())
  userId    String
  name      String
  email     String?
  createdAt DateTime @default(now())

  user              User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  sessionParticipants SessionParticipant[]
  itemSplits        ItemSplit[]

  @@index([userId])
}

// ... update other models to link to userId
```

**Get PostgreSQL Database:**
1. Sign up at [Neon](https://neon.tech) or [Supabase](https://supabase.com)
2. Create a new project
3. Copy the connection string
4. Update `.env`:
   ```
   DATABASE_URL="postgresql://user:password@host/database"
   ```

**Run Migration:**
```bash
npx prisma migrate dev --name add_user_auth
npx prisma generate
```

#### 7. Update API Routes to Filter by User

Example - Friends API:
```typescript
import { auth } from '@clerk/nextjs/server'

export async function GET() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const friends = await prisma.friend.findMany({
    where: { userId }, // Only get current user's friends
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(friends)
}
```

---

## Migration Checklist

- [ ] Sign up for Clerk (free tier)
- [ ] Install Clerk packages
- [ ] Setup Clerk middleware and providers
- [ ] Create sign-in/sign-up pages
- [ ] Sign up for Neon/Supabase
- [ ] Update database schema to include User model
- [ ] Migrate from SQLite to PostgreSQL
- [ ] Update all API routes to filter by userId
- [ ] Add authentication checks to all pages
- [ ] Test with multiple user accounts
- [ ] Deploy to Vercel

---

## Alternative: Keep SQLite for Development

If you want to test locally first:
1. Keep SQLite for development
2. Add Clerk auth but use a mock userId in development
3. When ready to deploy, switch to PostgreSQL

---

## My Recommendation

**For a production-ready, Splitwise-like app:**
→ Use **Clerk + PostgreSQL (Neon) + Vercel**

**Why:**
- Industry standard
- Free tier covers personal use
- Scales if app grows
- Multi-device support
- Easy sharing between users
- Professional auth flow
- Automatic backups

**Next Steps:**
1. Would you like me to implement Clerk authentication?
2. Should I help you migrate to PostgreSQL?
3. Or would you prefer to keep it local-only for now?

Let me know which direction you'd like to go!
