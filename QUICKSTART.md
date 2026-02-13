# ⚡ QUICKSTART GUIDE

Get the Early Hiring Signal SaaS running in 5 minutes!

## Prerequisites
- Node.js 18+ installed
- PostgreSQL 14+ installed
- Terminal/Command prompt

## 🚀 Fast Setup (macOS/Linux)

```bash
# 1. Run automated setup
chmod +x setup.sh
./setup.sh

# 2. Create database
createdb hiring_signals
psql -U postgres -d hiring_signals -f database/schema.sql

# 3. Start backend (Terminal 1)
cd backend
npm run dev

# 4. Start frontend (Terminal 2)  
cd frontend
npm start

# 5. Open http://localhost:3000
```

## 🪟 Windows Setup

```cmd
# 1. Install backend
cd backend
npm install

# 2. Install frontend
cd frontend
npm install

# 3. Setup environment
cd backend
copy .env.example .env
cd ../frontend
copy .env.example .env

# 4. Create database (in psql or pgAdmin)
CREATE DATABASE hiring_signals;
\i database/schema.sql

# 5. Start backend (Command Prompt 1)
cd backend
npm run dev

# 6. Start frontend (Command Prompt 2)
cd frontend
npm start

# 7. Open http://localhost:3000
```

## 🎯 First Steps

1. **Register Account** - Create your account at http://localhost:3000/register
2. **Explore Dashboard** - View stats and top opportunities
3. **Browse Companies** - Check hiring signals
4. **View Jobs** - See aggregated job postings
5. **Set Preferences** - Filter by role, location

## ⚙️ Configuration (Optional)

Edit `backend/.env` to add API keys for enhanced functionality:

```env
# Basic (Required)
DB_PASSWORD=your_postgres_password
JWT_SECRET=your-secret-key-here

# Optional (Works without these)
SERP_API_KEY=xxx         # Funding detection
ADZUNA_API_KEY=xxx       # Job aggregation
ANTHROPIC_API_KEY=xxx    # AI scoring
```

**Note**: The app works in development mode with mock data even without API keys!

## 🧪 Test the App

### Sample Data
The database schema includes sample companies and jobs:
- Razorpay, CRED, Zerodha, Swiggy, Ola
- Sample job postings
- Pre-calculated AI scores

### Create Your First Alert
1. Go to Dashboard
2. Click on a high-scored company
3. View details and job postings
4. Apply directly via the links

## 🆘 Common Issues

**Port 5000 already in use?**
```bash
# Change PORT in backend/.env
PORT=5001
```

**Can't connect to PostgreSQL?**
```bash
# Check PostgreSQL is running
# macOS: brew services start postgresql
# Linux: sudo systemctl start postgresql
# Windows: Start via Services
```

**Frontend can't reach backend?**
```bash
# Make sure backend is running on port 5000
# Check frontend/.env has correct API_URL
```

## 📖 Next Steps

- Read full [README.md](README.md) for detailed documentation
- Check [Database Schema](database/schema.sql) for data structure
- Explore [API Endpoints](README.md#-api-endpoints)
- Run the scheduler: `cd backend && npm run scheduler`

## 💡 Pro Tips

1. **Use sample data** - Database comes with pre-populated companies
2. **No API keys needed** - App works with mock data in development
3. **Check scheduler** - Run `npm run scheduler` for automated jobs
4. **Customize UI** - Edit `frontend/src/styles/App.css`

---

**Ready to discover early hiring opportunities!** 🎉

For detailed documentation, see [README.md](README.md)
