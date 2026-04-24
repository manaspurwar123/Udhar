# Udhar Management System

Mobile-first digital ledger app for small shopkeepers in India. The app tracks customers, credit and debit transactions, balances, and payment reminders via WhatsApp or SMS.

## Tech Stack

- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Database: MongoDB + Mongoose

## Features

- Add and manage customers with name and phone number
- Record credit and debit transactions
- Auto-calculate customer balance
- View transaction history per customer
- Send reminder links that open WhatsApp with a pre-filled message
- See total outstanding amount on the dashboard
- Optional API-key authentication via `x-api-key`

## Local Setup

### Backend

1. Copy `backend/.env.example` to `backend/.env`
2. Set `MONGODB_URI` and optionally `API_KEY`
3. Run:

```bash
cd backend
npm install
npm run dev
```

### Frontend

1. Copy `frontend/.env.example` to `frontend/.env`
2. Set `VITE_API_URL` and optionally `VITE_API_KEY`
3. Run:

```bash
cd frontend
npm install
npm run dev
```

## REST API Design

Base path: `/api`

### Health

- `GET /health` - health check

### Dashboard

- `GET /dashboard` - returns total outstanding balance and customer count

### Customers

- `GET /customers` - list customers
- `POST /customers` - create customer
- `GET /customers/:id` - get one customer plus transaction history
- `PUT /customers/:id` - update customer
- `DELETE /customers/:id` - delete customer and related transactions
- `POST /customers/:id/transactions` - add credit/debit transaction
- `GET /customers/:id/transactions` - fetch transaction history
- `GET /customers/:id/reminder-link?channel=whatsapp|sms` - generate reminder link

### Request Examples

```json
POST /customers
{
  "name": "Ramesh Kirana",
  "phoneNumber": "9876543210"
}
```

```json
POST /customers/:id/transactions
{
  "type": "credit",
  "amount": 500,
  "note": "Monthly groceries"
}
```

## Database Schema

### Customer

- `name` - string, required
- `phoneNumber` - string, required
- `balance` - number, default `0`
- `createdAt`, `updatedAt`

### Transaction

- `customer` - ObjectId reference to Customer
- `type` - `credit` or `debit`
- `amount` - number, required
- `note` - string, optional
- `createdAt`, `updatedAt`

## Balance Logic

- `credit` means udhar given, so balance increases
- `debit` means payment received, so balance decreases

## Reminder System

The reminder endpoint returns a WhatsApp URL with a pre-filled payment reminder message based on the current customer balance. SMS links are also supported for devices that can open `sms:` URLs.

## Optional Authentication

If `API_KEY` is set on the backend, the server expects an `x-api-key` header on every request. If it is unset, the app runs without auth.
