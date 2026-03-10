const mysql = require('mysql2');

// Database configuration
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', // Add your MySQL password here
  database: '1000tek',
  charset: 'utf8mb4'
});

// Connect to database
db.connect(err => {
  if (err) {
    console.error('❌ MySQL connection error:', err.message);
    console.error('Make sure:');
    console.error('1. MySQL server is running');
    console.error('2. Database "1000tek" exists');
    console.error('3. Username and password are correct');
    process.exit(1);
  }
  console.log('✅ Connected to MySQL database: 1000tek');
});

// Handle connection errors
db.on('error', (err) => {
  console.error('❌ Database error:', err);
  if (err.code === 'PROTOCOL_CONNECTION_LOST') {
    console.error('Database connection was closed.');
  }
  if (err.code === 'ER_CON_COUNT_ERROR') {
    console.error('Database has too many connections.');
  }
  if (err.code === 'ECONNREFUSED') {
    console.error('Database connection was refused.');
  }
});

module.exports = db;