import { Sequelize } from 'sequelize';
import logger from '../utils/logger.js';

const DB_NAME = process.env.DB_NAME || 'erp_db';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_HOST = process.env.DB_HOST || '127.0.0.1';
const DB_PORT = parseInt(process.env.DB_PORT, 10) || 3306;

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

    await sequelize.sync({ alter: false });
    logger.info('Database tables synchronized');
  } catch (error) {
    logger.error(`MySQL connection error: ${error.message}`);
    process.exit(1);
  }
};

export { sequelize };
export default connectDB;
