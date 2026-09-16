import { Sequelize, DataTypes } from 'sequelize';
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

const syncMissingColumns = async (queryInterface) => {
  const tables = await queryInterface.showAllTables();

  if (tables.includes('users')) {
    const userCols = await queryInterface.describeTable('users');
    if (!userCols.permissions) {
      await queryInterface.addColumn('users', 'permissions', {
        type: DataTypes.TEXT,
        defaultValue: '[]',
      });
      logger.info('Added missing column: users.permissions');
    }
    if (!userCols.must_change_password) {
      await queryInterface.addColumn('users', 'must_change_password', {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      });
      logger.info('Added missing column: users.must_change_password');
    }
  }

  if (tables.includes('services')) {
    const svcCols = await queryInterface.describeTable('services');
    if (!svcCols.created_by) {
      await queryInterface.addColumn('services', 'created_by', {
        type: DataTypes.INTEGER,
        allowNull: true,
      });
      logger.info('Added missing column: services.created_by');
    }
    if (!svcCols.category) {
      await queryInterface.addColumn('services', 'category', {
        type: DataTypes.STRING(50),
        allowNull: true,
      });
      logger.info('Added missing column: services.category');
    }
  }

  if (tables.includes('appointments')) {
    const aptCols = await queryInterface.describeTable('appointments');
    if (!aptCols.duration) {
      await queryInterface.addColumn('appointments', 'duration', {
        type: DataTypes.INTEGER,
        allowNull: true,
      });
      logger.info('Added missing column: appointments.duration');
    }
    const aptIndexes = await queryInterface.showIndex('appointments');
    const uniqueSlotIndex = aptIndexes.find((i) => i.name === 'appointments_staff_id_booking_date_slot_time' && i.unique);
    if (uniqueSlotIndex) {
      try {
        await queryInterface.addIndex('appointments', ['staff_id', 'booking_date', 'slot_time'], {
          name: 'appointments_staff_booking_slot',
        });
        await queryInterface.removeIndex('appointments', 'appointments_staff_id_booking_date_slot_time');
        logger.info('Replaced unique appointments slot index with non-unique (completed/cancelled appointments no longer block rebooking the slot)');
      } catch (error) {
        logger.warn(`Skipped replacing appointments unique slot index: ${error.message}`);
      }
    }
  }

  if (tables.includes('invoices')) {
    const invCols = await queryInterface.describeTable('invoices');
    if (invCols.customer_id && invCols.customer_id.allowNull === false) {
      const [fks] = await sequelize.query(
        'SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE ' +
        "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'invoices' " +
        "AND COLUMN_NAME = 'customer_id' AND REFERENCED_TABLE_NAME IS NOT NULL",
      );
      for (const fk of fks) {
        await queryInterface.removeConstraint('invoices', fk.CONSTRAINT_NAME);
        logger.info(`Dropped FK ${fk.CONSTRAINT_NAME} from invoices.customer_id`);
      }
      await queryInterface.changeColumn('invoices', 'customer_id', {
        type: DataTypes.INTEGER,
        allowNull: true,
      });
      logger.info('Made nullable: invoices.customer_id');
    }
    if (!invCols.guest_customer_name) {
      await queryInterface.addColumn('invoices', 'guest_customer_name', {
        type: DataTypes.STRING(100),
        allowNull: true,
      });
      logger.info('Added missing column: invoices.guest_customer_name');
    }
    if (!invCols.guest_customer_mobile) {
      await queryInterface.addColumn('invoices', 'guest_customer_mobile', {
        type: DataTypes.STRING(20),
        allowNull: true,
      });
      logger.info('Added missing column: invoices.guest_customer_mobile');
    }
  }

  if (tables.includes('customers')) {
    const custIndexes = await queryInterface.showIndex('customers');
    if (!custIndexes.some((i) => i.name === 'customers_mobile_unique')) {
      try {
        await queryInterface.addIndex('customers', ['mobile'], {
          unique: true,
          name: 'customers_mobile_unique',
        });
        logger.info('Added unique index: customers.mobile');
      } catch (error) {
        logger.warn(`Skipped unique index customers.mobile: ${error.message}`);
      }
    }
    if (!custIndexes.some((i) => i.name === 'customers_email_unique')) {
      try {
        await queryInterface.addIndex('customers', ['email'], {
          unique: true,
          name: 'customers_email_unique',
        });
        logger.info('Added unique index: customers.email');
      } catch (error) {
        logger.warn(`Skipped unique index customers.email: ${error.message}`);
      }
    }
  }

  if (tables.includes('staff_attendances')) {
    const attCols = await queryInterface.describeTable('staff_attendances');
    if (!attCols.approval_status) {
      await queryInterface.addColumn('staff_attendances', 'approval_status', {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        defaultValue: 'pending',
      });
      logger.info('Added missing column: staff_attendances.approval_status');
    }
  }
};

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    logger.info(`MySQL Connected: ${DB_HOST}:${DB_PORT}/${DB_NAME}`);

    const queryInterface = sequelize.getQueryInterface();
    await syncMissingColumns(queryInterface);

    await sequelize.sync();
    logger.info('Database tables synchronized');
  } catch (error) {
    logger.error(`MySQL connection error: ${error.message}`);
    process.exit(1);
  }
};

export { sequelize };
export default connectDB;
