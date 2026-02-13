# 🚀 Early Hiring Signal AI SaaS

A production-ready, full-stack SaaS platform that helps job seekers discover early hiring opportunities using AI-powered signals, funding detection, and multi-source job aggregation.

![Platform Screenshot](https://via.placeholder.com/1200x600/1a1a2e/6366f1?text=Early+Hiring+Signal+Platform)

## ✨ Features

### Core Capabilities
- 🤖 **AI-Powered Hiring Probability Scoring** - Predicts likelihood of hiring (1-10 score)
- 💰 **Funding Detection** - Monitors recent funding rounds from news sources
- 📊 **Job Aggregation** - Real-time job postings from multiple sources
- 🔍 **Career Page Monitoring** - Tracks changes in company career pages
- 🎯 **Smart Filtering** - Filter by role, location, company size, hiring probability
- 📧 **HR Contact Enrichment** - Find public HR contacts for direct outreach
- 🎮 **Gamification** - Early Bird Score for applying early
- 🔔 **Smart Alerts** - Get notified about high-probability opportunities

### Tech Stack
- **Frontend**: React 18, React Router, Lucide Icons
- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL 14+
- **AI**: Claude API (Anthropic) / OpenAI
- **Job APIs**: Adzuna, Indeed, Wellfound
- **Data Sources**: SerpAPI, Crunchbase
- **Authentication**: JWT
- **Deployment**: Docker-ready

---

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL 14+
- (Optional) API keys for enhanced functionality

### 1. Clone & Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd early-hiring-signal-saas

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Database Setup

```bash
# Create PostgreSQL database
createdb hiring_signals

# Run schema
psql -U postgres -d hiring_signals -f ../database/schema.sql

# OR if you have PostgreSQL running:
cd backend
npm run setup-db
```

### 3. Environment Configuration

#### Backend (.env)
```bash
cd backend
cp .env.example .env
# Edit .env with your configuration
```

Required variables:
```env
PORT=5000
DB_USER=postgres
DB_HOST=localhost
DB_NAME=hiring_signals
DB_PASSWORD=your_password
JWT_SECRET=your-secret-key
FRONTEND_URL=http://localhost:3000
```

Optional API keys (app works without these in development):
```env
SERP_API_KEY=xxx              # For funding detection
ADZUNA_APP_ID=xxx             # For job aggregation
ADZUNA_API_KEY=xxx            # For job aggregation
ANTHROPIC_API_KEY=xxx         # For AI scoring
```

#### Frontend (.env)
```bash
cd frontend
cp .env.example .env
```

```env
REACT_APP_API_URL=http://localhost:5000/api
```

---

## 🚀 Running the Application

### Development Mode

**Terminal 1 - Backend**
```bash
cd backend
npm run dev
```
Server runs on http://localhost:5000

**Terminal 2 - Frontend**
```bash
cd frontend
npm start
```
App runs on http://localhost:3000

**Terminal 3 - Scheduler (Optional)**
```bash
cd backend
npm run scheduler
```
Runs automated jobs for funding detection, job aggregation, and AI scoring

### Production Mode

```bash
# Backend
cd backend
npm start

# Frontend (build and serve)
cd frontend
npm run build
# Serve the build folder with nginx/apache
```

---

## 📊 System Architecture

```
┌─────────────────────────────────────────────┐
│           React Frontend (Port 3000)         │
│  Dashboard │ Companies │ Jobs │ Auth         │
└─────────────────┬───────────────────────────┘
                  │
                  ↓ API Calls (JWT Auth)
┌─────────────────────────────────────────────┐
│        Express.js Backend (Port 5000)        │
│  Auth │ Companies │ Jobs │ AI Scores         │
└─────────────────┬───────────────────────────┘
                  │
        ┌─────────┴─────────┐
        ↓                   ↓
┌──────────────┐    ┌──────────────┐
│  PostgreSQL  │    │  External    │
│   Database   │    │  APIs        │
│              │    │  • SerpAPI   │
│  • Companies │    │  • Adzuna    │
│  • Jobs      │    │  • Claude AI │
│  • Funding   │    │  • Hunter.io │
│  • AI Scores │    └──────────────┘
└──────────────┘
        ↑
        │
┌──────────────┐
│  Scheduler   │
│  (Cron Jobs) │
│              │
│  • Funding   │
│  • Jobs      │
│  • AI Score  │
└──────────────┘
```

---

## 🗄️ Database Schema

### Main Tables
- **companies** - Company profiles with career page URLs
- **funding_events** - Funding rounds (Series A, B, C, etc.)
- **job_postings** - Aggregated job listings
- **ai_hiring_scores** - AI-generated hiring probability scores
- **users** - User accounts and preferences
- **user_alerts** - Custom alert configurations

### Key Features
- Automatic deduplication
- Soft deletes with `is_active` flags
- Indexes for performance
- Sample data included

---

## 🤖 AI Scoring System

The AI scoring system analyzes multiple signals to predict hiring probability:

### Signals Analyzed
1. **Funding Events** - Recent capital raises
2. **Job Postings** - Active open positions
3. **Career Page Changes** - Website updates
4. **Timeline** - Recency of signals

### Scoring Algorithm
- **Score**: 1-10 (10 = highest probability)
- **Confidence**: 0.0-1.0
- **Predicted Role**: DevOps, Fullstack, Backend, Cloud
- **Timeline**: 0-7 days, 8-30 days, 30+ days

### Implementation
```javascript
// Rule-based scoring (works without API key)
- Recent funding (within 90 days): +3 points
- Active job postings: +1 per posting (max +3)
- Career page updates: +1-2 points

// AI-enhanced scoring (with Anthropic API key)
- Uses Claude to analyze context
- Generates natural language reasoning
- Higher accuracy predictions
```

---

## 📅 Automated Scheduler

The scheduler runs background jobs:

### Job Schedule
| Job | Frequency | Description |
|-----|-----------|-------------|
| Funding Detection | Daily 6 AM | Scans news for funding announcements |
| Job Aggregation | Every 6 hours | Pulls fresh job postings |
| AI Scoring | Every 12 hours | Scores all active companies |
| Cleanup | Daily 2 AM | Archives old data |

### Running Scheduler
```bash
cd backend
npm run scheduler
```

---

## 🎨 Frontend Design

### Design Philosophy
- **Bold & Distinctive** - Avoids generic AI aesthetics
- **Dark Theme** - Modern gradient backgrounds
- **Animations** - Smooth transitions and micro-interactions
- **Typography** - Poppins + JetBrains Mono
- **Color Palette** - Indigo/Purple/Teal accents

### Key Components
- Animated stats cards
- Real-time job listings
- AI score badges
- Filtering system
- Responsive design

---

## 🔐 API Endpoints

### Authentication
```
POST /api/auth/register  - Create account
POST /api/auth/login     - Login
```

### Companies
```
GET  /api/companies           - List companies
GET  /api/companies/:id       - Company details
```

### Jobs
```
GET  /api/jobs                - List jobs
```

### AI Scores
```
GET  /api/scores/top          - Top scored companies
```

### Dashboard
```
GET  /api/dashboard/stats     - Dashboard statistics
```

### Alerts
```
GET    /api/alerts            - User alerts
POST   /api/alerts            - Create alert
DELETE /api/alerts/:id        - Delete alert
```

All protected endpoints require JWT token:
```
Authorization: Bearer <token>
```

---

## 💡 Usage Examples

### Register & Login
```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Fetch Top Opportunities
```bash
curl http://localhost:5000/api/scores/top?min_score=8 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🚢 Deployment

### Option 1: Traditional Hosting

**Backend (Node.js)**
```bash
# Build
cd backend
npm install --production

# Run with PM2
pm2 start server.js --name "early-hire-api"
pm2 start scheduler.js --name "early-hire-scheduler"
```

**Frontend (Static)**
```bash
cd frontend
npm run build
# Serve build/ with nginx/apache
```

### Option 2: Docker (Coming Soon)

```bash
docker-compose up -d
```

### Environment Variables in Production
- Change `JWT_SECRET` to a strong random key
- Use environment-specific database credentials
- Set `NODE_ENV=production`
- Configure CORS for your domain
- Enable HTTPS

---

## 📈 Scalability

### Current Capacity
- Supports hundreds of concurrent users
- Handles 10,000+ companies
- Processes 50,000+ job postings
- API rate limiting built-in

### Optimization Strategies
1. **Database**: Add indexes for new query patterns
2. **Caching**: Use Redis for frequently accessed data
3. **API**: Implement request batching
4. **Frontend**: Code splitting and lazy loading
5. **CDN**: Serve static assets via CDN

---

## 🔒 Security

### Implemented
- ✅ JWT authentication
- ✅ Password hashing (bcrypt)
- ✅ SQL injection protection (parameterized queries)
- ✅ Rate limiting
- ✅ Helmet.js security headers
- ✅ CORS configuration
- ✅ Input validation

### Recommendations
- Use HTTPS in production
- Implement refresh tokens
- Add 2FA for sensitive accounts
- Regular security audits
- Keep dependencies updated

---

## 🎯 Monetization Plan

### Tier Structure

| Feature | Free | Pro ($19/mo) | Enterprise |
|---------|------|--------------|------------|
| AI Scores | ✅ Basic | ✅ Advanced | ✅ Custom |
| Companies Tracked | 20 | Unlimited | Unlimited |
| Job Alerts | 2 | 10 | Unlimited |
| HR Contacts | ❌ | ✅ | ✅ |
| API Access | ❌ | ✅ | ✅ |
| Priority Support | ❌ | ✅ | ✅ |
| Custom Integrations | ❌ | ❌ | ✅ |

### Implementation
- Stripe integration (add to backend)
- Subscription management
- Usage tracking
- Feature flags

---

## 🛠️ Troubleshooting

### Database Connection Error
```
Error: connect ECONNREFUSED
```
**Solution**: Ensure PostgreSQL is running and credentials are correct

### API Key Errors
```
Warning: SERP_API_KEY not set
```
**Solution**: This is normal. App works in development mode without API keys using mock data.

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution**: Change PORT in .env or kill the process using the port

### Frontend Can't Connect to Backend
**Solution**: Check REACT_APP_API_URL in frontend/.env matches backend PORT

---

## 📚 MVP Roadmap

### Week 1-2: Core Infrastructure ✅
- [x] Database schema design
- [x] Backend API setup
- [x] Authentication system
- [x] Frontend shell

### Week 3-4: Data Collection
- [x] Funding detection service
- [x] Job aggregation service
- [x] Career page monitoring
- [x] Scheduler implementation

### Week 5-6: AI & Polish
- [x] AI scoring system
- [x] Dashboard UI
- [x] Filtering & search
- [ ] Alert system (email)
- [ ] Payment integration

### Post-MVP
- [ ] Mobile app (React Native)
- [ ] Chrome extension
- [ ] Slack/Discord integration
- [ ] Advanced analytics
- [ ] Machine learning improvements

---

## 🤝 Contributing

### Development Workflow
1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

### Code Style
- ESLint configuration included
- Prettier for formatting
- Follow existing patterns

---

## 📄 License

MIT License - see LICENSE file for details

---

## 🙏 Acknowledgments

- **Anthropic** - Claude AI API
- **Adzuna** - Job aggregation API
- **SerpAPI** - Search results API
- **Lucide** - Beautiful icons
- **Community** - All contributors

---

## 📞 Support

- **Documentation**: This README
- **Issues**: GitHub Issues
- **Email**: support@earlyhire.com (example)
- **Community**: Discord (coming soon)

---

## 🎉 Quick Start Summary

```bash
# 1. Setup database
createdb hiring_signals
psql -U postgres -d hiring_signals -f database/schema.sql

# 2. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 3. Configure environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Edit .env files with your configuration

# 4. Run the app
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm start

# 5. Open browser
# http://localhost:3000

# 6. Register account and start exploring!
```

---

**Built with ❤️ for job seekers worldwide**

*Making early opportunities accessible to everyone*
