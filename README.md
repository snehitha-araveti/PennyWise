# 💰 PennyWise

### Personal Finance Management Platform

**Take control of your money. Track smarter. Save better.**

PennyWise is a full-stack personal finance management platform that helps users organize their financial activities in one place. It provides tools to track income and expenses, manage monthly budgets, monitor savings goals, and keep track of recurring payments and subscriptions.

With an interactive dashboard and visual financial summaries, PennyWise makes it easier to understand spending patterns and stay organized with personal finances.

<p align="center">
  <a href="https://penny-wise-rho.vercel.app/"><strong>🌐 Live Application</strong></a>
  &nbsp; • &nbsp;
  <a href="https://github.com/snehitha-araveti/PennyWise"><strong>📂 Source Code</strong></a>
</p>

---

## ✨ Key Features

### 📊 Financial Dashboard

- View total income, expenses, and net cash flow.
- Monitor recent financial transactions.
- Visualize income versus expenses.
- Analyze spending distribution through interactive charts.
- Get a consolidated overview of financial activity.

### 💳 Transaction Management

- Add income and expense transactions.
- Organize transactions using categories.
- View transaction history in a structured interface.
- Monitor individual transaction amounts and details.

### 🎯 Savings Goals

- Create personalized savings goals.
- Define target savings amounts.
- Record contributions towards goals.
- Track saved amounts and remaining balances.
- Monitor goal progress through visual indicators.

### 📅 Monthly Budget Management

- Create monthly spending budgets.
- Allocate budgets to different expense categories.
- Track actual spending against planned budgets.
- Monitor budget utilization through progress indicators.

### 🔔 Bills & Subscriptions

- Keep track of recurring bills and subscriptions.
- Monitor recurring payment amounts.
- View payment status and payment schedules.
- Organize regular financial commitments.

### 🔐 User Authentication

- User registration and login.
- JWT-based authentication.
- Protected application routes and user-specific financial data.

---

## 🖥️ Application Preview

### 1. Dashboard

The dashboard provides a consolidated view of financial activity, including income, expenses, net cash flow, transaction summaries, and spending visualizations.

![PennyWise Dashboard](screenshots/screenshot14.jpeg)

### 2. Transaction Management

Manage income and expense transactions through a structured interface.

![Transaction Management](screenshots/screenshot5.jpeg)

### 3. Monthly Budgets

Set category-wise spending limits and monitor budget utilization.

![Monthly Budgets](screenshots/screenshot13.jpeg)

### 4. Savings Goals

Create financial goals, record contributions, and track progress towards savings targets.

![Savings Goals](screenshots/screenshot12.jpeg)

![Savings Goal Details](screenshots/screenshot2.jpeg)

### 5. Bills & Subscriptions

Monitor recurring financial commitments and subscription information.

![Bills and Subscriptions](screenshots/screenshot11.jpeg)

### 6. Recurring Payments

View and manage recurring payment information.

![Recurring Payments](screenshots/screenshot10.jpeg)

### 7. Authentication

A dedicated login interface for accessing the application.

![PennyWise Login](screenshots/screenshot8.jpeg)

---

## 🛠️ Technology Stack

| Layer               | Technologies          |
| ------------------- | --------------------- |
| Frontend            | React.js, Vite        |
| Styling             | CSS                   |
| Backend             | Node.js, Express.js   |
| Database            | MongoDB Atlas         |
| ODM                 | Mongoose              |
| Authentication      | JSON Web Tokens (JWT) |
| API Communication   | Axios                 |
| Data Visualization  | Recharts              |
| Icons               | Lucide React          |
| Version Control     | Git, GitHub           |
| Frontend Deployment | Vercel                |
| Backend Deployment  | Render                |

---

## 🏗️ System Architecture

PennyWise follows a client-server architecture with a React frontend, Express backend, and MongoDB database.

```text
                  USER
                    |
                    v
          +-------------------+
          |   React Frontend  |
          |      (Vite)       |
          |     Vercel        |
          +-------------------+
                    |
                    | HTTP / REST API
                    | Axios
                    v
          +-------------------+
          |  Express Backend  |
          |     Node.js       |
          |      Render       |
          +-------------------+
                    |
          +---------+---------+
          |                   |
          v                   v
   +-------------+    +----------------+
   | JWT         |    | Mongoose ODM   |
   | Auth        |    | Data Models    |
   +-------------+    +----------------+
                             |
                             v
                    +----------------+
                    |  MongoDB Atlas |
                    | Cloud Database |
                    +----------------+
```

### Application Workflow

1. Users interact with the React frontend.
2. The frontend communicates with backend REST API endpoints.
3. Express handles incoming requests and application logic.
4. JWT authentication protects authorized resources.
5. Mongoose interacts with MongoDB Atlas.
6. The backend returns responses to the frontend.
7. React updates the interface with the retrieved information.

---

## 📁 Project Structure

```text
PennyWise/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── screenshots/
│   ├── screenshot1.jpeg
│   ├── screenshot2.jpeg
│   ├── ...
│   └── screenshot14.jpeg
│
├── .gitignore
└── README.md
```

_Note: The structure above is illustrative. Adjust folder names to match the actual repository._

---

## ⚙️ Local Installation and Setup

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- MongoDB local installation or MongoDB Atlas account
- Git

### 1. Clone the repository

```bash
git clone https://github.com/snehitha-araveti/PennyWise.git

cd PennyWise
```

### 2. Configure the backend

```bash
cd server

npm install
```

Create a `.env` file in the `server` directory.

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
CLIENT_ORIGIN=http://localhost:5173
```

Add the JWT secret and any other required environment variables using the exact names expected by the backend source code.

Start the backend:

```bash
node server.js
```

Backend address:

`http://localhost:5000`

### 3. Configure the frontend

Open a new terminal:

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

Frontend address:

`http://localhost:5173`

### 4. Access the application

Open the frontend URL in your browser and register or log in to start using PennyWise.

---

## ☁️ Deployment

PennyWise is deployed using cloud hosting services.

| Component | Platform      | Purpose                     |
| --------- | ------------- | --------------------------- |
| Frontend  | Vercel        | Hosts the React application |
| Backend   | Render        | Hosts the Express REST API  |
| Database  | MongoDB Atlas | Cloud database storage      |

**Live URLs**

- Frontend: https://penny-wise-rho.vercel.app/
- Backend: https://pennywise-backend-d17n.onrender.com

Environment variables are configured through the respective hosting platforms rather than committed to the repository.

---

## 🔒 Security Considerations

- Sensitive credentials are stored in environment variables.
- `.env` files are excluded from version control.
- JWT-based authentication is used for protected resources.
- CORS is configured to allow the deployed frontend to communicate with the backend.
- Database access is managed through MongoDB Atlas.

---

## 🚀 Future Enhancements

Potential improvements for future versions include:

- Downloadable financial reports in CSV and PDF formats.
- Advanced financial analytics and spending trends.
- Custom date-range reports.
- Improved bill payment reminders.
- Enhanced mobile responsiveness.
- Additional financial insights and personalized summaries.

---

## 👩‍💻 Author

**Snehitha Araveti**

B.Tech – Computer Science and Engineering

- GitHub: [@snehitha-araveti](https://github.com/snehitha-araveti)

---

<p align="center">
  <strong>PennyWise</strong><br>
  Making personal finance management simpler, smarter, and more organized.
</p>
