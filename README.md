# E<Stocks — MERN E-Commerce Application

A responsive green-and-white online store built with MongoDB, Express, React and Node.js.

## Requirements
- Node.js 18+
- MongoDB local installation or MongoDB Atlas connection

## Setup (Windows PowerShell)

1. Extract the ZIP and open the `E-Stocks` folder in VS Code.
2. Install root helper and app dependencies:
   ```bash
   npm install
   npm run install:all
   ```
3. Create `backend/.env` by copying `backend/.env.example`. Set `MONGODB_URI` and replace `JWT_SECRET` with a long random value.
4. Create `frontend/.env` by copying `frontend/.env.example`.
5. Seed sample products and the development admin:
   ```bash
   npm run seed
   ```
6. Start backend and frontend:
   ```bash
   npm run dev
   ```
7. Open http://localhost:5173

## Development admin
- Email: `admin@estocks.local`
- Password: `Admin123!`

Change this password and remove/replace the seeded credentials before deploying publicly. Public registration always creates a normal user; only an administrator can create/manage products or update order status.

## Main functionality
- Customer registration/login with JWT and bcrypt password hashing
- Product catalog, search and category filtering
- Persistent browser cart
- Checkout with stock validation and order creation
- Customer order history and status tracking
- Admin product create/edit/delete
- Admin order list and status updates
- Green-and-white responsive layout

## API overview
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/products`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`
- `POST /api/orders`, `GET /api/orders/mine`, `GET /api/orders`, `PATCH /api/orders/:id/status`
- `GET /api/health`

Admin routes require `Authorization: Bearer <token>` and an admin account.

## Notes
- Checkout is a demo checkout; it does not collect payment. Add a payment provider before accepting real payments.
- Order creation uses a MongoDB transaction. For transactions, use MongoDB Atlas or a local replica-set deployment; a standalone MongoDB server does not support transactions.
- Configure `CLIENT_URL` in the backend environment for your deployed frontend URL, and `VITE_API_URL` in the frontend environment for your deployed backend API URL.
- The visible brand is written as `E<Stocks`; the HTML page title safely encodes the `<` character.
