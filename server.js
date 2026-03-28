const express    = require('express');
const mysql      = require('mysql2');
const cors       = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ── Database Connection ──
const db = mysql.createConnection({
  host:     'localhost',
  user:     'root',         // your MySQL username
  password: 'anees@shaik', // your MySQL password
  database: 'mhp_canteen'
});

db.connect(err => {
  if (err) { console.error('DB connection failed:', err); return; }
  console.log('✅ Connected to MySQL database');
});

// ROUTE 0: Health Check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// ── ROUTE 1: Login ──
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const sql = 'SELECT * FROM users WHERE username = ? AND password = ?';
  db.query(sql, [username, password], (err, results) => {
    if (err) return res.status(500).json({ error: 'Server error' });
    if (results.length > 0) {
      res.json({ success: true, message: 'Login successful' });
    } else {
      res.json({ success: false, message: 'Invalid credentials' });
    }
  });
});

// ── ROUTE 2: Place Order ──
app.post('/api/place-order', (req, res) => {
  const { customer_name, room_number, block_name,
          delivery_time, total_amount, payment_method, items } = req.body;

  const orderSql = `INSERT INTO orders 
    (customer_name, room_number, block_name, delivery_time, total_amount, payment_method)
    VALUES (?, ?, ?, ?, ?, ?)`;

  db.query(orderSql,
    [customer_name, room_number, block_name, delivery_time, total_amount, payment_method],
    (err, result) => {
      if (err) return res.status(500).json({ error: 'Failed to save order' });

      const orderId = result.insertId;

      // Insert each dish as an order item
      const itemSql = `INSERT INTO order_items 
        (order_id, dish_name, quantity, unit_price, total_price) VALUES ?`;
      const itemValues = items.map(i => [orderId, i.dish, i.qty, i.price, i.total]);

      db.query(itemSql, [itemValues], (err2) => {
        if (err2) return res.status(500).json({ error: 'Failed to save items' });
        res.json({ success: true, orderId: orderId });
      });
    }
  );
});

// ── ROUTE 3: Get All Orders (Admin) ──
app.get('/api/orders', (req, res) => {
  const sql = `SELECT o.*, GROUP_CONCAT(oi.dish_name) AS dishes
               FROM orders o
               LEFT JOIN order_items oi ON o.id = oi.order_id
               GROUP BY o.id ORDER BY o.created_at DESC`;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: 'Failed to fetch orders' });
    res.json(results);
  });
});

app.listen(3000, () => console.log('🚀 Server running on http://localhost:3000'));
