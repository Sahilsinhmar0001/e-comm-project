require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const mysql = require('mysql2/promise');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(bodyParser.json());

if(!process.env.DATABASE_URL){
  console.warn('WARNING: DATABASE_URL not set. See .env.example');
}

const pool = mysql.createPool({
  uri: process.env.DATABASE_URL || 'mysql://user:pass@localhost:3306/ecomdb',
  waitForConnections: true,
  connectionLimit: 10
});

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || '',
  key_secret: process.env.RAZORPAY_KEY_SECRET || ''
});

// Health
app.get('/api/health', (req,res) => res.json({ok:true}));

// Products: list with pagination, filtering, search
app.get('/api/products', async (req,res) => {
  try {
    const q = req.query.q || '';
    const category = req.query.category;
    const page = parseInt(req.query.page||'1',10);
    const limit = Math.min(parseInt(req.query.limit||'20',10), 100);
    const offset = (page-1)*limit;

    let where = 'WHERE 1=1';
    const params = [];
    if(q){
      where += ' AND (title LIKE ? OR description LIKE ? OR brand LIKE ?)';
      params.push('%'+q+'%','%'+q+'%','%'+q+'%');
    }
    if(category){
      where += ' AND category = ?';
      params.push(category);
    }
    const [rows] = await pool.query(`SELECT SQL_CALC_FOUND_ROWS * FROM products ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
    const [[{ 'FOUND_ROWS()': total }]] = await pool.query('SELECT FOUND_ROWS()');
    res.json({ products: rows, page, limit, total: total });
  } catch(err){
    console.error(err);
    res.status(500).json({ error: 'failed to fetch products' });
  }
});

// Product details
app.get('/api/products/:id', async (req,res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if(rows.length===0) return res.status(404).json({ error: 'not found' });
    res.json(rows[0]);
  } catch(err){
    console.error(err);
    res.status(500).json({ error: 'failed to fetch product' });
  }
});

// Create Razorpay order and local order entry
app.post('/api/create-order', async (req,res) => {
  try {
    const { userId, amount } = req.body; // amount in paise
    if(!amount || amount <= 0) return res.status(400).json({ error: 'invalid amount' });

    const conn = await pool.getConnection();
    try {
      const [insertRes] = await conn.query('INSERT INTO orders (user_id, amount) VALUES (?, ?)', [userId||null, amount]);
      const localOrderId = insertRes.insertId;

      const options = { amount: amount, currency: 'INR', receipt: `rcpt_${localOrderId}` };
      const rOrder = await razorpay.orders.create(options);

      await conn.query('UPDATE orders SET razorpay_order_id = ? WHERE id = ?', [rOrder.id, localOrderId]);
      res.json({ orderId: localOrderId, razorpayOrderId: rOrder.id, amount: rOrder.amount });
    } finally {
      conn.release();
    }
  } catch(err){
    console.error(err);
    res.status(500).json({ error: 'create order failed' });
  }
});

// Verify payment
app.post('/api/verify-payment', async (req,res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
      .update(razorpay_order_id + '|' + razorpay_payment_id).digest('hex');
    if(expected !== razorpay_signature) return res.status(400).json({ ok:false, msg:'invalid signature' });

    await pool.query('UPDATE orders SET razorpay_payment_id = ?, status = ? WHERE id = ?', [razorpay_payment_id, 'paid', orderId]);
    res.json({ ok:true });
  } catch(err){
    console.error(err);
    res.status(500).json({ error: 'verification failed' });
  }
});

// Webhook endpoint (optional)
app.post('/api/razorpay-webhook', async (req,res) => {
  const secret = process.env.WEBHOOK_SECRET || '';
  const signature = req.headers['x-razorpay-signature'] || '';
  const payload = JSON.stringify(req.body || {});
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  if(secret && signature !== expected) {
    console.warn('Invalid webhook signature');
    return res.status(400).json({ ok:false });
  }
  // handle events: payment.captured etc.
  console.log('Webhook event', req.body && req.body.event);
  res.json({ ok:true });
});

// Import endpoints (stubs) - they expect server-side API keys and will upsert into DB
app.post('/api/import/seed-csv', async (req,res) => {
  try {
    // run seed script - for safety, only if allowed via env flag
    const allow = process.env.ALLOW_CSV_SEED === '1';
    if(!allow) return res.status(403).json({ error: 'csv seed not allowed on this server' });
    const script = path.join(__dirname, 'scripts', 'seed_from_csv.js');
    const { exec } = require('child_process');
    exec(`node ${script}`, { env: process.env }, (err, stdout, stderr) => {
      if(err) {
        console.error(err);
        return res.status(500).json({ error: 'seed failed', details: stderr });
      }
      res.json({ ok:true, out: stdout });
    });
  } catch(err){
    console.error(err);
    res.status(500).json({ error: 'import failed' });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log('Server listening on', PORT));
