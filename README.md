# PDF Manager Application

A secure PDF management application built with Next.js, PostgreSQL, and Redis.

## Setup and Configuration

### 1. Install Dependencies

```bash
npm install
# or
yarn install
```

### 2. Environment Setup

1. Copy the environment template:
```bash
cp .env.example .env
```

2. Generate a secure NextAuth secret:
```bash
openssl rand -base64 32
```

3. Update `.env` with your configuration:
- Set `NEXTAUTH_SECRET` with the generated secret
- Update `NEXTAUTH_URL` (use `http://localhost:3000` for development)
- Configure your PostgreSQL credentials in `DATABASE_URL`
- Set your Redis connection in `REDIS_URL`

### 3. Database Setup

1. Initialize Prisma:
```bash
npx prisma generate
npx prisma migrate dev --name init
```

2. This will:
- Create database tables
- Generate Prisma Client
- Apply initial migrations

### 4. Authentication Setup (NextAuth.js)

The application uses NextAuth.js for authentication and session management. Here's what's configured:

#### Built-in Features:
- JWT-based session handling
- Role-based access control (Admin/User)
- Secure password handling
- Redis-based session storage

#### User Roles:
- **Admin**: Full access (upload, read, manage files)
- **User**: Read-only access to authorized files

#### Authentication Flow:
1. Users sign in via `/login` page
2. JWT tokens are generated and encrypted
3. Sessions are managed in Redis
4. Role-based access is enforced on all routes

### 5. Start Development Server

```bash
npm run dev
# or
yarn dev
```

## Implementation Guide

### 1. Protected API Routes

Use the following pattern to protect your API routes:

```typescript
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }
  // Your protected route logic
}
```

### 2. Protected Pages

Protect your frontend pages using the useSession hook:

```typescript
import { useSession } from "next-auth/react";

export default function ProtectedPage() {
  const { data: session } = useSession();
  if (!session) return <div>Access Denied</div>;
  return <div>Protected Content</div>;
}
```

### 3. Role-Based Access Control

Check user roles in your components:

```typescript
// In API routes
if (session?.user?.role !== 'ADMIN') {
  return new Response("Admin access required", { status: 403 });
}

// In React components
{session?.user?.role === 'ADMIN' && (
  <Button>Admin Only Action</Button>
)}
```

## Security Best Practices

1. **Environment Variables**:
   - Never commit `.env` to version control
   - Use different secrets for development and production
   - Rotate production secrets periodically

2. **Production Deployment**:
   - Use HTTPS only
   - Set secure cookie options
   - Configure proper CORS settings
   - Use strong, unique secrets

## Docker Setup

Start all services using Docker Compose:

```bash
docker-compose up -d
```

This will initialize:
- Next.js application
- PostgreSQL database
- Redis server

## Production Checklist

Before deploying to production:

1. Update environment variables:
```env
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-secure-production-secret
```

2. Security checklist:
- [ ] HTTPS enabled
- [ ] Secure secrets configured
- [ ] Database backups setup
- [ ] Rate limiting implemented
- [ ] CORS properly configured
- [ ] Session security hardened
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
