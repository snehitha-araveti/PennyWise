# PennyWise – Personal Finance Management Application

PennyWise is a full-stack personal finance management application designed to help users track their income and expenses, manage monthly budgets, monitor savings goals, and keep track of recurring payments and bills.

The application provides a centralized dashboard with financial summaries and visual insights to make personal money management easier.

## Live Demo

- **Frontend:** https://penny-wise-rho.vercel.app/
- **Backend:** https://pennywise-backend-d17n.onrender.com
- **Source Code:** https://github.com/snehitha-araveti/PennyWise

## Features

### 1. User Authentication

- User registration and login.
- JWT-based authentication.
- Protected application features for authenticated users.

### 2. Financial Dashboard

- Overview of total income and expenses.
- Net cash flow summary.
- Transaction summary.
- Income and expense visualization.
- Spending breakdown chart.

### 3. Transaction Management

- View recent financial transactions.
- Add income and expense transactions.
- Organize transactions by category.
- View transaction details in a structured table.

### 4. Monthly Budget Management

- Create monthly budgets.
- Set spending limits for categories.
- Monitor spending against allocated budgets.
- View budget utilization through progress indicators.

### 5. Savings Goals

- Create individual savings goals.
- Set target amounts and track saved amounts.
- Monitor savings progress.
- Add contributions towards goals.
- View goal completion status.

### 6. Bills and Subscriptions

- Track recurring payments.
- Manage monthly subscriptions and bills.
- View payment amounts and payment status.
- Monitor upcoming and recurring expenses.

## Technology Stack

| Layer            | Technologies          |
| ---------------- | --------------------- |
| Frontend         | React.js, Vite, CSS   |
| Backend          | Node.js, Express.js   |
| Database         | MongoDB Atlas         |
| ODM              | Mongoose              |
| Authentication   | JSON Web Tokens (JWT) |
| HTTP Client      | Axios                 |
| Charts           | Recharts              |
| Icons            | Lucide React          |
| Frontend Hosting | Vercel                |
| Backend Hosting  | Render                |

## Application Architecture

PennyWise follows a client-server architecture.

```text
             USER
               |
               v
       React Frontend
          (Vercel)
               |
          HTTP Requests
               |
               v
       Express REST API
          (Render)
               |
        Authentication
          (JWT)
               |
               v
       Mongoose Models
               |
               v
        MongoDB Atlas
```

The React frontend communicates with the Express backend through REST APIs. The backend handles application logic, authentication, and database operations using Mongoose. MongoDB Atlas stores the application data.

## Screenshots

### Login

![PennyWise Login](screenshots/screenshot8.jpeg)

### Dashboard

![PennyWise Dashboard](screenshots/screenshot6.jpeg)

### Transaction Management

![Transaction Management](screenshots/screenshot5.jpeg)

### Monthly Budgets

![Monthly Budgets](screenshots/screenshot13.jpeg)

### Savings Goals

![Savings Goals](screenshots/screenshot3.jpeg)

![Savings Goal Details](screenshots/screenshot12.jpeg)

### Bills and Subscriptions

![Bills and Subscriptions](screenshots/screenshot11.jpeg)

### Recurring Payments

![Recurring Payments](screenshots/screenshot10.jpeg)

## Local Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB local installation or MongoDB Atlas account
- Git

### 1. Clone the repository

```bash
git clone https://github.com/snehitha-araveti/PennyWise.git
cd PennyWise
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
CLIENT_ORIGIN=http://localhost:5173
```

Add your JWT secret using the exact environment variable name expected by the backend code.

Start the backend:

```bash
node server.js
```

The backend will run on:

`http://localhost:5000`

### 3. Set up the frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

The frontend will run on the local Vite development URL, usually:

`http://localhost:5173`

## Deployment

PennyWise is deployed using the following services:

- **Vercel:** Hosts the React frontend.
- **Render:** Hosts the Node.js and Express backend.
- **MongoDB Atlas:** Provides the cloud-hosted database.

Environment variables are configured separately in the hosting platforms to keep application credentials out of the source code.

## Future Enhancements

- Financial reports with customizable date ranges.
- Export transactions as CSV or PDF.
- Improved recurring payment reminders.
- Enhanced financial analytics.
- Mobile-responsive improvements.

## Author

**Snehitha Araveti**

B.Tech – Computer Science and Engineering

- GitHub: https://github.com/snehitha-araveti

---

_PennyWise – Making personal finance management simpler and more organized._
