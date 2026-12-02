import { DataTypes } from 'sequelize';

export const up = async (queryInterface) => {
  // ── Users ────────────────────────────────────────────────────────
  await queryInterface.createTable('users', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    phone: { type: DataTypes.STRING(20) },
    password: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM('admin', 'staff'), defaultValue: 'staff' },
    refresh_token: { type: DataTypes.STRING },
    token_version: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // ── Customers ────────────────────────────────────────────────────
  await queryInterface.createTable('customers', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    mobile: { type: DataTypes.STRING(20), allowNull: false },
    email: { type: DataTypes.STRING },
    gender: { type: DataTypes.ENUM('male', 'female') },
    address: { type: DataTypes.TEXT },
    membership: { type: DataTypes.ENUM('new', 'regular', 'premium'), defaultValue: 'new' },
    notes: { type: DataTypes.STRING(500) },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // ── Services ─────────────────────────────────────────────────────
  await queryInterface.createTable('services', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    service_name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    duration: { type: DataTypes.INTEGER, allowNull: false },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // ── Staff ────────────────────────────────────────────────────────
  await queryInterface.createTable('staff', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING },
    phone: { type: DataTypes.STRING(20) },
    role: { type: DataTypes.STRING(50), allowNull: false },
    specialization: { type: DataTypes.TEXT, defaultValue: '[]' },
    commission: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0 },
    total_services_completed: { type: DataTypes.INTEGER, defaultValue: 0 },
    total_revenue: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
    average_rating: { type: DataTypes.DECIMAL(3, 2), defaultValue: 0 },
    total_appointments: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    user_id: { type: DataTypes.INTEGER, unique: true },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // ── Appointments ─────────────────────────────────────────────────
  await queryInterface.createTable('appointments', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    customer_id: { type: DataTypes.INTEGER, allowNull: false },
    service_id: { type: DataTypes.INTEGER, allowNull: true },
    staff_id: { type: DataTypes.INTEGER, allowNull: false },
    booking_date: { type: DataTypes.DATEONLY, allowNull: false },
    slot_time: { type: DataTypes.STRING(5), allowNull: false },
    status: { type: DataTypes.ENUM('scheduled', 'completed', 'cancelled', 'no-show'), defaultValue: 'scheduled' },
    notes: { type: DataTypes.STRING(300) },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // ── Invoices ─────────────────────────────────────────────────────
  await queryInterface.createTable('invoices', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    customer_id: { type: DataTypes.INTEGER, allowNull: false },
    booking_id: { type: DataTypes.INTEGER, allowNull: true },
    invoice_number: { type: DataTypes.STRING(20), unique: true },
    amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
    tax: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
    total_amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
    discount: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0 },
    final_amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
    payment_mode: { type: DataTypes.ENUM('UPI', 'Cash', 'Card', 'NetBanking', 'Cheque'), allowNull: false },
    payment_status: { type: DataTypes.ENUM('pending', 'paid', 'partial'), defaultValue: 'paid' },
    date: { type: DataTypes.DATEONLY, defaultValue: DataTypes.NOW },
    notes: { type: DataTypes.STRING(300) },
    created_by: { type: DataTypes.INTEGER },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // ── Payments ─────────────────────────────────────────────────────
  await queryInterface.createTable('payments', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    invoice_id: { type: DataTypes.INTEGER, allowNull: false },
    payment_mode: { type: DataTypes.ENUM('UPI', 'Cash', 'Card', 'NetBanking', 'Cheque'), allowNull: false },
    amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // ── Invoice Service Items ────────────────────────────────────────
  await queryInterface.createTable('invoice_service_items', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    invoice_id: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING(100), allowNull: false },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    quantity: { type: DataTypes.INTEGER, defaultValue: 1 },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // ── Inventory ────────────────────────────────────────────────────
  await queryInterface.createTable('inventory', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    product_name: { type: DataTypes.STRING(150), allowNull: false, unique: true },
    quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    unit: { type: DataTypes.STRING(20), defaultValue: 'pcs' },
    supplier: { type: DataTypes.STRING(150) },
    cost_price: { type: DataTypes.DECIMAL(10, 2) },
    low_stock_threshold: { type: DataTypes.INTEGER, defaultValue: 10 },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // ── Staff Attendances ────────────────────────────────────────────
  await queryInterface.createTable('staff_attendances', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    staff_id: { type: DataTypes.INTEGER, allowNull: false },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    status: { type: DataTypes.ENUM('present', 'absent', 'half-day', 'leave'), allowNull: false },
    check_in: { type: DataTypes.STRING(5) },
    check_out: { type: DataTypes.STRING(5) },
    notes: { type: DataTypes.STRING(200) },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // ── Customer Service History ──────────────────────────────────────
  await queryInterface.createTable('customer_service_history', {
    customer_id: { type: DataTypes.INTEGER, allowNull: false, primaryKey: true },
    invoice_id: { type: DataTypes.INTEGER, allowNull: false, primaryKey: true },
  });

  // ── Indexes ──────────────────────────────────────────────────────
  await queryInterface.addIndex('customers', ['mobile']);
  await queryInterface.addIndex('customers', ['name', 'mobile'], { type: 'FULLTEXT' });
  await queryInterface.addIndex('services', ['service_name']);
  await queryInterface.addIndex('appointments', ['staff_id', 'booking_date', 'slot_time'], { unique: true });
  await queryInterface.addIndex('appointments', ['customer_id', 'booking_date']);
  await queryInterface.addIndex('appointments', ['booking_date', 'status']);
  await queryInterface.addIndex('invoices', ['customer_id', 'date']);
  await queryInterface.addIndex('invoices', ['date']);
  await queryInterface.addIndex('invoices', ['invoice_number']);
  await queryInterface.addIndex('payments', ['invoice_id']);
  await queryInterface.addIndex('inventory', ['product_name'], { type: 'FULLTEXT' });
  await queryInterface.addIndex('inventory', ['quantity']);
  await queryInterface.addIndex('staff', ['name'], { type: 'FULLTEXT' });
  await queryInterface.addIndex('staff', ['is_active']);
  await queryInterface.addIndex('staff_attendances', ['staff_id', 'date'], { unique: true });
};

export const down = async (queryInterface) => {
  await queryInterface.dropTable('customer_service_history');
  await queryInterface.dropTable('staff_attendances');
  await queryInterface.dropTable('inventory');
  await queryInterface.dropTable('invoice_service_items');
  await queryInterface.dropTable('payments');
  await queryInterface.dropTable('invoices');
  await queryInterface.dropTable('appointments');
  await queryInterface.dropTable('staff');
  await queryInterface.dropTable('services');
  await queryInterface.dropTable('customers');
  await queryInterface.dropTable('users');
};
