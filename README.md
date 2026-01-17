# Expense Tracker

A simple Next.js application for tracking group expenses on trips. Perfect for friends who split costs and need to keep track of who owes whom.

## Features

- **User Authentication**: Secure login with username and password
- **Admin Controls**: Admins can create trips and add members
- **Trip Management**: Create trips and invite members
- **Expense Tracking**: Add expenses and split equally among selected members
- **Settlement Recording**: Track when debts are paid back
- **Balance Calculation**: Automatic calculation of who owes whom
- **Overall Balances**: View balances aggregated across all trips

## Tech Stack

- **Framework**: Next.js 15 (App Router) with TypeScript
- **Database**: MongoDB Atlas
- **Authentication**: iron-session + bcrypt
- **Styling**: Tailwind CSS
- **Validation**: Zod

## Getting Started

### Prerequisites

- Node.js 18+ installed
- MongoDB Atlas account (or local MongoDB instance)

### Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure MongoDB Connection**

   Update `.env.local` with your MongoDB credentials:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/expense-tracker?appName=Cluster0
   SECRET_COOKIE_PASSWORD=46470d4ea3285a4685a542867dbb564e4fc2bd004d680830c226d43c01975344
   NODE_ENV=development
   ```

   **MongoDB Atlas Setup:**
   - Go to [MongoDB Atlas](https://cloud.mongodb.com/)
   - Create a new cluster (or use existing)
   - Click "Database Access" → Create database user with username and password
   - Click "Network Access" → Add IP address (use 0.0.0.0/0 for development, or your specific IP)
   - Click "Connect" → Choose "Connect your application"
   - Copy the connection string and replace `<username>`, `<password>`, and `<cluster>` in `.env.local`

3. **Initialize Database**
   ```bash
   npm run init-db
   ```

   This creates the necessary indexes in MongoDB.

4. **Start Development Server**
   ```bash
   npm run dev
   ```

5. **Access the Application**

   Open [http://localhost:3000](http://localhost:3000) in your browser.

### First Time Setup

1. **Register Your First User**
   - Click "Sign up" on the login page
   - Create a username and password
   - You'll be automatically logged in

2. **Make Yourself an Admin**

   To create trips, you need admin privileges. Connect to your MongoDB database and run:

   ```javascript
   db.users.updateOne(
     { username: "youruser" },
     { $set: { isAdmin: true } }
   )
   ```

   You can do this via:
   - MongoDB Atlas web interface (Collections → users → Edit document)
   - MongoDB Compass (GUI tool)
   - MongoDB Shell

3. **Create Your First Trip**
   - After becoming admin, you'll see "Create New Trip" button
   - Add trip name, description, and search for users to add as members
   - Click "Create Trip"

## Usage Guide

### Creating a Trip (Admin Only)

1. Click "Create New Trip" from the dashboard
2. Enter trip name (e.g., "Tokyo Trip 2026")
3. Add optional description
4. Search and select members to add to the trip
5. Click "Create Trip"

### Adding an Expense

1. Navigate to a trip
2. Click "Add Expense"
3. Enter description (e.g., "Dinner at restaurant")
4. Enter total amount
5. Select which members to split the cost with
6. The app automatically calculates equal shares
7. Click "Add Expense"

### Recording a Settlement

1. Navigate to a trip
2. Go to "Settlements" tab
3. Click "Record Settlement"
4. Select who you paid
5. Enter the amount
6. Add optional note
7. Click "Record Settlement"

### Viewing Balances

**Trip-Level Balances:**
- Navigate to any trip
- Go to "Balances" tab
- See who owes whom for that specific trip

**Overall Balances:**
- Click "Balances" in the navigation
- See aggregated balances across all your trips
- View total amount you owe and total amount owed to you

## Project Structure

```
expense-tracker/
├── src/
│   ├── app/
│   │   ├── (auth)/              # Authentication pages
│   │   │   ├── login/
│   │   │   └── register/
│   │   ├── (dashboard)/         # Protected dashboard pages
│   │   │   ├── trips/
│   │   │   │   ├── new/         # Create trip (admin only)
│   │   │   │   └── [id]/        # Trip detail page
│   │   │   ├── balances/        # Overall balances
│   │   │   ├── layout.tsx       # Dashboard layout with nav
│   │   │   └── page.tsx         # Trip list (home)
│   │   └── api/
│   │       ├── auth/            # Auth API routes
│   │       ├── trips/           # Trip management APIs
│   │       └── users/           # User search API
│   ├── components/
│   │   └── ui/                  # Reusable UI components
│   ├── lib/
│   │   ├── auth/                # Authentication utilities
│   │   ├── db/                  # Database connection & models
│   │   ├── utils/               # Balance calculation logic
│   │   └── types/               # TypeScript types & Zod schemas
│   └── middleware.ts            # Route protection
├── scripts/
│   └── init-db.ts              # Database initialization
└── .env.local                  # Environment variables
```

## Database Schema

### Collections

**users**
- `_id`: ObjectId
- `username`: string (unique, indexed)
- `passwordHash`: string
- `isAdmin`: boolean
- `createdAt`: Date

**trips**
- `_id`: ObjectId
- `name`: string
- `description`: string (optional)
- `members`: Array of { userId, username, joinedAt }
- `createdBy`: ObjectId (reference to users)
- `createdAt`: Date
- `isActive`: boolean

**expenses**
- `_id`: ObjectId
- `tripId`: ObjectId (reference to trips)
- `description`: string
- `amount`: number
- `currency`: string (default: "USD")
- `paidBy`: { userId, username }
- `splitBetween`: Array of { userId, username, share }
- `date`: Date
- `createdAt`: Date

**settlements**
- `_id`: ObjectId
- `tripId`: ObjectId (reference to trips)
- `from`: { userId, username }
- `to`: { userId, username }
- `amount`: number
- `note`: string (optional)
- `settledAt`: Date
- `createdAt`: Date

## Troubleshooting

### MongoDB Connection Issues

**Error: "bad auth : authentication failed"**
- Verify username and password in MongoDB Atlas
- Check that you created a database user (not just a cluster user)
- Ensure your IP address is whitelisted in Network Access

**Error: "Please add MONGODB_URI to .env.local"**
- Make sure `.env.local` file exists in the project root
- Verify the `MONGODB_URI` variable is set correctly

### Cannot Create Trips

**Issue: "Only admins can create trips" error**
- You need to manually set `isAdmin: true` for your user in MongoDB
- See "Make Yourself an Admin" in First Time Setup section

### Session/Login Issues

**Issue: Redirected to login after refresh**
- Clear browser cookies and try logging in again
- Verify `SECRET_COOKIE_PASSWORD` is set in `.env.local`

## Development

### Available Scripts

- `npm run dev` - Start development server (http://localhost:3000)
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run init-db` - Initialize database indexes
- `npm run lint` - Run ESLint

### Making Changes

The app uses:
- **Server Components** for initial data fetching
- **Client Components** ('use client') for interactive features
- **API Routes** for backend logic
- **iron-session** for secure session management
- **Zod** for input validation

## Security Notes

- Passwords are hashed with bcrypt (10 rounds)
- Sessions are encrypted with iron-session
- Admin-only routes are protected via middleware
- Input validation on both client and server
- MongoDB connection uses TLS encryption

## Future Enhancements

Possible improvements (not currently implemented):
- Custom split amounts/percentages
- Multi-currency support with conversion
- Expense editing/deletion
- Optimal settlement suggestions (debt simplification)
- Email notifications
- Receipt image uploads
- Export to CSV/PDF
- Mobile app

## License

MIT

## Support

For issues or questions, please contact the development team or create an issue in the repository.
