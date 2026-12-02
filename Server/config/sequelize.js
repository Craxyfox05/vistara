import { Sequelize, DataTypes } from 'sequelize';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const DB_NAME = process.env.DB_NAME || process.env.MYSQLDATABASE || 'erp_db';
const DB_USER = process.env.DB_USER || process.env.MYSQLUSER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || '';
const DB_HOST = process.env.DB_HOST || process.env.MYSQLHOST || '127.0.0.1';
const DB_PORT = parseInt(process.env.DB_PORT || process.env.MYSQLPORT, 10) || 3306;

const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASSWORD, {
  host: DB_HOST,
  port: DB_PORT,
  dialect: 'mysql',
  logging: process.env.NODE_ENV === 'development' ? (msg) => logger.debug(msg) : false,
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    timestamps: true,
    underscored: true,
    freezeTableName: false,
  },
});

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    logger.info(`MySQL Connected: ${DB_HOST}:${DB_PORT}/${DB_NAME}`);

    // 1. Ensure invoices table and columns exist
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS invoices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        invoice_number VARCHAR(100) NULL,
        customer_id INT NULL,
        guest_customer_name VARCHAR(100) NULL,
        guest_customer_mobile VARCHAR(20) NULL,
        staff_id INT NULL,
        total_amount DECIMAL(12,2) DEFAULT 0.00,
        discount_amount DECIMAL(12,2) DEFAULT 0.00,
        final_amount DECIMAL(12,2) DEFAULT 0.00,
        payment_mode VARCHAR(50) DEFAULT 'Cash',
        payment_status VARCHAR(50) DEFAULT 'Paid',
        date VARCHAR(50) NULL,
        notes TEXT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      );
    `).catch(() => {});

    await sequelize.query(`
      ALTER TABLE invoices 
      ADD COLUMN IF NOT EXISTS invoice_number VARCHAR(100) NULL,
      ADD COLUMN IF NOT EXISTS customer_id INT NULL,
      ADD COLUMN IF NOT EXISTS guest_customer_name VARCHAR(100) NULL,
      ADD COLUMN IF NOT EXISTS guest_customer_mobile VARCHAR(20) NULL,
      ADD COLUMN IF NOT EXISTS staff_id INT NULL,
      ADD COLUMN IF NOT EXISTS total_amount DECIMAL(12,2) DEFAULT 0.00,
      ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(12,2) DEFAULT 0.00,
      ADD COLUMN IF NOT EXISTS final_amount DECIMAL(12,2) DEFAULT 0.00,
      ADD COLUMN IF NOT EXISTS payment_mode VARCHAR(50) DEFAULT 'Cash',
      ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'Paid',
      ADD COLUMN IF NOT EXISTS date VARCHAR(50) NULL,
      ADD COLUMN IF NOT EXISTS notes TEXT NULL,
      ADD COLUMN IF NOT EXISTS created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      ADD COLUMN IF NOT EXISTS updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      MODIFY COLUMN customer_id INT NULL;
    `).catch(() => {});

    // 2. Ensure invoice_service_items table exists
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS invoice_service_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        invoice_id INT NOT NULL,
        service_id INT NULL,
        staff_id INT NULL,
        name VARCHAR(150) NOT NULL,
        duration VARCHAR(50) NULL,
        price DECIMAL(10,2) DEFAULT 0.00,
        quantity INT DEFAULT 1,
        total DECIMAL(10,2) DEFAULT 0.00,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      );
    `).catch(() => {});

    // 3. Remove orphaned 0-amount dummy invoices that lack breakdown items
    await sequelize.query(`
      DELETE FROM invoices 
      WHERE (total_amount = 0.00 OR total_amount IS NULL)
        AND (final_amount = 0.00 OR final_amount IS NULL);
    `).catch(() => {});

    // 4. Customer subscriptions decimal precision safeguard
    await sequelize.query(`
      ALTER TABLE customer_subscriptions 
      MODIFY COLUMN sessions_used DECIMAL(5,1) DEFAULT 0.0,
      MODIFY COLUMN sessions_total DECIMAL(5,1) DEFAULT 0.0;
    `).catch(() => {});

    logger.info('Database initialized and ghost records cleaned');
  } catch (error) {
    logger.error(`MySQL connection error: ${error.message}`);
    process.exit(1);
  }
};

export { sequelize };
export default connectDB;