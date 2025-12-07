# E-Commerce Production Scaffold

This scaffold contains a production-ready structure for an e-commerce application:
- Backend: Node.js (Express), MySQL (AWS RDS), Razorpay integration for payments.
- Frontend: React + Vite + Tailwind CSS, simple product listing and cart.
- Seed CSV and seed script to populate products (no API keys needed).
- Dockerfiles for backend and frontend.

## Quickstart (local development)

1. Copy `.env.example` to `.env` in `backend/` and set `DATABASE_URL` to a local MySQL instance, e.g.:
   `mysql://root:password@127.0.0.1:3306/ecomdb`
2. Run DB init script: `mysql -u root -p < backend/init_mysql.sql`
3. Install backend deps and seed:
   ```
   cd backend
   npm ci
   npm run seed
   npm start
   ```
4. Run frontend:
   ```
   cd frontend
   npm ci
   npm run dev
   ```
5. Open frontend (Vite) at http://localhost:5173 and backend at http://localhost:4000

## Deployment

- Build and push backend Docker image, deploy on EC2 / ECS / Elastic Beanstalk.
- Use AWS RDS (MySQL) for production DB. Set `DATABASE_URL` to the RDS endpoint.
- Host frontend as static site on S3 + CloudFront or as container behind ALB.
- Configure Razorpay keys in backend environment and set `NODE_ENV=production`.

## Notes

- Importers for Amazon & Flipkart are intentionally left as stubs. Use official APIs and provide credentials.
- Do not expose secrets in the frontend.
