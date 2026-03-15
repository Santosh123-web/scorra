# SCORRA — Professional Social Platform for Athletes

A full-stack social platform built for athletes, coaches, and sponsors.

---

## Tech Stack

**Frontend:** React 18 + Vite + React Router v6 + Socket.io-client + Anime.js  
**Backend:** Node.js + Express + PostgreSQL + Redis + Socket.io + AWS S3  
**Auth:** JWT (access + refresh tokens) + Google OAuth + OTP email verification  

---

## Project Structure

```
SCOORA/
├── backend/
│   ├── src/
│   │   ├── server.js              ← Express app entry point
│   │   ├── config/
│   │   │   ├── database.js        ← PostgreSQL pool
│   │   │   ├── env.js             ← Environment config
│   │   │   ├── redis.js           ← Redis / in-memory cache
│   │   │   └── s3.js              ← AWS S3 / local storage
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js
│   │   │   ├── errorHandler.middleware.js
│   │   │   ├── rateLimiter.middleware.js
│   │   │   ├── rbac.middleware.js
│   │   │   ├── upload.middleware.js
│   │   │   └── validate.middleware.js
│   │   └── modules/
│   │       ├── auth/              ← Register, Login, OTP, Google, Forgot/Reset/Change Password
│   │       ├── users/             ← Profile, Follow/Unfollow, Search, Suggestions
│   │       ├── posts/             ← Feed, Explore, Create, Like, Save, Comment
│   │       ├── messages/          ← Conversations, Real-time messages
│   │       └── notifications/     ← Get, unread count, mark-read
│   ├── database/
│   │   ├── schema.sql             ← Full DB schema (run once)
│   │   └── migration_v2.sql       ← Add phone + date_of_birth columns
│   ├── package.json
│   └── .env.example
└── client/
    ├── src/
    │   ├── App.jsx                ← Routes
    │   ├── index.css              ← Design system (Syne + DM Sans)
    │   ├── main.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx    ← Multi-account management
    │   ├── utils/
    │   │   └── api.js             ← Axios + auto token refresh
    │   ├── hooks/
    │   │   └── useToast.js
    │   ├── components/
    │   │   ├── Navbar.jsx         ← Top bar + bottom nav + notification badge
    │   │   └── PostCard.jsx       ← Reusable post component
    │   └── pages/
    │       ├── Login.jsx          ← Anime.js animations
    │       ├── Register.jsx       ← 3-step wizard (role → details → password)
    │       ├── VerifyOtp.jsx      ← 6-box OTP input
    │       ├── ForgotPassword.jsx ← Email → OTP → new password
    │       ├── Feed.jsx           ← Infinite scroll + suggestions
    │       ├── CreatePost.jsx     ← Camera + photo/video upload
    │       ├── Profile.jsx        ← Avatar upload + follow/unfollow + edit
    │       ├── Explore.jsx        ← Search + role filter
    │       ├── Messages.jsx       ← Real-time Socket.io chat
    │       ├── Notifications.jsx  ← Activity feed
    │       └── Settings.jsx       ← Password, accounts, delete, legal URLs
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## Quick Start

### 1. Database Setup

```bash
# Create PostgreSQL database
createdb scorra

# Run schema (creates all tables)
psql -d scorra -f backend/database/schema.sql

# Run migration (adds phone + DOB fields)
psql -d scorra -f backend/database/migration_v2.sql
```

### 2. Backend Setup

```bash
cd backend

# Copy and fill in your environment variables
cp .env.example .env
# Edit .env with your DB credentials, JWT secrets, SMTP, etc.

npm install
npm run dev
# → Runs on http://localhost:5000
```

### 3. Frontend Setup

```bash
cd client

npm install
npm run dev
# → Runs on http://localhost:3000
# Vite proxies /api → http://localhost:5000 automatically
```

---

## Environment Variables (backend/.env)

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=scorra
DB_USER=postgres
DB_PASSWORD=your_password

# JWT (change these in production!)
JWT_SECRET=your_jwt_secret_min_32_chars
JWT_REFRESH_SECRET=your_refresh_secret_min_32_chars
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d

# Email (for OTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Google OAuth (optional)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# AWS S3 (optional — falls back to local uploads/)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=us-east-1
AWS_S3_BUCKET=scorra-media
```

---

## API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Register with email, phone, DOB, sport |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/verify-otp` | Verify email OTP |
| POST | `/api/auth/resend-otp` | Resend OTP |
| POST | `/api/auth/forgot-password` | Send reset OTP |
| POST | `/api/auth/reset-password` | Reset with OTP + new password |
| POST | `/api/auth/change-password` | Change password (authenticated) |
| POST | `/api/auth/google` | Google OAuth |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Logout |
| GET  | `/api/auth/me` | Get current user |

### Users
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/users/search?q=&role=` | Search users |
| GET | `/api/users/suggestions` | Follow suggestions |
| GET | `/api/users/:username` | Get profile |
| PUT | `/api/users/profile` | Update profile + avatar upload |
| POST | `/api/users/:id/follow` | Follow user |
| DELETE | `/api/users/:id/follow` | Unfollow user |
| GET | `/api/users/:id/followers` | Get followers |
| GET | `/api/users/:id/following` | Get following |
| POST | `/api/users/onboarding` | Complete onboarding |
| DELETE | `/api/users/account` | Delete account |

### Posts
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/posts/feed` | Get feed |
| GET | `/api/posts/explore` | Explore posts |
| POST | `/api/posts` | Create post (multipart) |
| GET | `/api/posts/:id` | Get single post |
| DELETE | `/api/posts/:id` | Delete post |
| POST | `/api/posts/:id/like` | Toggle like |
| POST | `/api/posts/:id/save` | Toggle save |
| GET | `/api/posts/:id/comments` | Get comments |
| POST | `/api/posts/:id/comments` | Add comment |
| GET | `/api/posts/user/:userId` | Get user's posts |

### Messages
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/messages/conversations` | List conversations |
| POST | `/api/messages/conversations` | Get or create conversation |
| GET | `/api/messages/conversations/:id/messages` | Get messages |
| POST | `/api/messages/conversations/:id/messages` | Send message |

### Notifications
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/notifications` | Get notifications |
| GET | `/api/notifications/unread-count` | Get unread count |
| PUT | `/api/notifications/read` | Mark as read |

---

## Features Implemented

- ✅ **Multi-account support** — add accounts, switch between them in Settings
- ✅ **Forgot Password** — email OTP → reset flow
- ✅ **Change Password** — from Settings (authenticated)
- ✅ **Camera access** — capture photos directly in CreatePost
- ✅ **Avatar upload** — tap camera icon on profile photo
- ✅ **Follow / Unfollow** — on Profile and Explore pages
- ✅ **Real-time Messages** — Socket.io with typing indicators
- ✅ **Notifications** — likes, comments, follows with unread badge
- ✅ **Settings page** — password, accounts, notification toggles, delete account
- ✅ **Privacy Policy URL** — https://scorra.app/privacy-policy
- ✅ **Support URL** — https://scorra.app/support
- ✅ **Anime.js animations** — Login, Register, Profile, Explore, Notifications
- ✅ **Unique UI** — Syne + DM Sans fonts, deep navy + electric cyan palette
- ✅ **Auto token refresh** — transparent 401 handling in api.js
- ✅ **3-step registration** — role → personal info → password + sport
- ✅ **Detailed profile** — phone, DOB, sport category, position, team

---

## Legal URLs (App Store Checklist)

- **Privacy Policy:** https://scorra.app/privacy-policy
- **Support URL:** https://scorra.app/support
- **Terms of Service:** https://scorra.app/terms

These are referenced in:
- `client/index.html` (meta tags)
- `Login.jsx` and `Register.jsx` (footer links)
- `Settings.jsx` (support & legal section)
- `backend/src/server.js` (`/privacy` and `/support` routes)
