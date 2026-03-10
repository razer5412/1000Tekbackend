const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./config/database');

// Import routes
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const orderRoutes = require('./routes/orderRoutes');
const userRoutes = require('./routes/userRoutes');
const statsRoutes = require('./routes/statsRoutes');

// Import middleware
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

/* =========================
   MIDDLEWARE
========================= */
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/* =========================
   INITIALIZE DATABASE
========================= */
async function initializeDB() {
  try {
    return new Promise((resolve, reject) => {
      db.query('SELECT * FROM admins LIMIT 1', async (err, admins) => {
        if (err) {
          console.error('❌ Error checking admins:', err);
          reject(err);
          return;
        }

        if (admins.length === 0) {
          console.log('Creating default admin...');
          const hashedPassword = await bcrypt.hash('admin123', 10);

          db.query(
            'INSERT INTO admins (email, password, role) VALUES (?, ?, ?)',
            ['admin@serviceinfo.tn', hashedPassword, 'admin'],
            (err) => {
              if (err) {
                console.error('❌ Error creating admin:', err);
                reject(err);
              } else {
                console.log('✅ Default admin created with email: admin@serviceinfo.tn, password: admin123');
                resolve();
              }
            }
          );
        } else {
          console.log('✅ Admin exists. Email:', admins[0].email);
          resolve();
        }
      });
    });
  } catch (err) {
    console.error('❌ Error initializing database:', err);
  }
}

/* =========================
   API ROUTES
========================= */
app.use('/api', authRoutes);
app.use('/api', productRoutes);
app.use('/api', categoryRoutes);
app.use('/api', orderRoutes);
app.use('/api', userRoutes);
app.use('/api', statsRoutes);

/* =========================
   HTML ROUTES (VIEWS)
========================= */
app.get('/', (req, res) => res.redirect('/admin'));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public/login.html')));
app.get('/admin/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'public/dashboard.html')));
app.get('/admin/products', (req, res) => res.sendFile(path.join(__dirname, 'public/products.html')));
app.get('/admin/commandes', (req, res) => res.sendFile(path.join(__dirname, 'public/commandes.html')));
app.get('/admin/clients', (req, res) => res.sendFile(path.join(__dirname, 'public/clients.html')));

/* =========================
   ERROR HANDLING
========================= */
app.use(notFound);
app.use(errorHandler);

/* =========================
   START SERVER
========================= */
(async () => {
  await initializeDB();
  app.listen(PORT, () => {
    console.log('\n🚀 1000 TEK Backend Server Started (MVC Architecture)');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📡 Server: http://localhost:${PORT}`);
    console.log(`🔐 Admin panel: http://localhost:${PORT}/admin`);
    console.log(`📚 API: http://localhost:${PORT}/api`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  });
})();

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  db.end();
  process.exit(0);
});