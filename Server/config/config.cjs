require('dotenv').config();

const shared = {
  username: process.env.DB_USER || process.env.MYSQLUSER || 'root',
  password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || '',
  database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'erp_db',
  host: process.env.DB_HOST || process.env.MYSQLHOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || process.env.MYSQLPORT, 10) || 3306,
  dialect: 'mysql',
  seederStorage: 'sequelize',
  migrationStorageTableName: 'sequelize_meta',
};

module.exports = {
  development: { ...shared },
  test: { ...shared, database: process.env.DB_NAME_TEST || `${shared.database}_test` },
  production: { ...shared },
};
