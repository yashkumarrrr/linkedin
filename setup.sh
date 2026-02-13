#!/bin/bash

echo "🚀 Early Hiring Signal AI SaaS - Quick Setup"
echo "============================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check PostgreSQL
if ! command -v psql &> /dev/null; then
    echo "⚠️  PostgreSQL not found. Please install PostgreSQL 14+ or update DB_HOST in .env"
fi

echo "📦 Installing dependencies..."
echo ""

# Install backend dependencies
echo "   Backend..."
cd backend
npm install --silent
cd ..

# Install frontend dependencies
echo "   Frontend..."
cd frontend
npm install --silent
cd ..

echo ""
echo "✅ Dependencies installed!"
echo ""

# Setup environment files
echo "⚙️  Setting up environment files..."
if [ ! -f backend/.env ]; then
    cp backend/.env.example backend/.env
    echo "   Created backend/.env - Please edit with your configuration"
fi

if [ ! -f frontend/.env ]; then
    cp frontend/.env.example frontend/.env
    echo "   Created frontend/.env"
fi

echo ""
echo "📊 Database setup..."
echo ""
echo "   To setup the database, run:"
echo "   ${GREEN}createdb hiring_signals${NC}"
echo "   ${GREEN}psql -U postgres -d hiring_signals -f database/schema.sql${NC}"
echo ""

echo "✨ Setup complete!"
echo ""
echo "🚀 To start the application:"
echo ""
echo "   1. Terminal 1 (Backend):"
echo "      ${GREEN}cd backend && npm run dev${NC}"
echo ""
echo "   2. Terminal 2 (Frontend):"
echo "      ${GREEN}cd frontend && npm start${NC}"
echo ""
echo "   3. Open http://localhost:3000 in your browser"
echo ""
echo "📚 Read README.md for detailed instructions"
echo ""
