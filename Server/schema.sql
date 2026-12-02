CREATE DATABASE IF NOT EXISTS erp_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE erp_db;

DROP TABLE IF EXISTS subscription_usages;
DROP TABLE IF EXISTS customer_subscriptions;
DROP TABLE IF EXISTS membership_settings;
DROP TABLE IF EXISTS customer_service_history;
DROP TABLE IF EXISTS service_providers;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS invoice_service_items;
DROP TABLE IF EXISTS enquiries;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS staff_attendances;
DROP TABLE IF EXISTS inventory;
DROP TABLE IF EXISTS staff;
DROP TABLE IF EXISTS services;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS membership_plans;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'staff') NOT NULL DEFAULT 'staff',
    permissions TEXT NOT NULL DEFAULT '[]',
    refresh_token VARCHAR(255) DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    token_version INT NOT NULL DEFAULT 0,
    must_change_password TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY users_email_unique (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE customers (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    email VARCHAR(255) DEFAULT NULL,
    gender ENUM('male', 'female') DEFAULT NULL,
    address TEXT DEFAULT NULL,
    membership ENUM('new', 'regular', 'premium') NOT NULL DEFAULT 'new',
    notes VARCHAR(500) DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY customers_mobile_unique (mobile),
    UNIQUE KEY customers_email_unique (email),
    FULLTEXT KEY idx_customers_search (name, mobile)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE services (
    id INT NOT NULL AUTO_INCREMENT,
    service_name VARCHAR(100) NOT NULL,
    duration INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    category VARCHAR(50) DEFAULT NULL,
    created_by INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY services_service_name_unique (service_name),
    KEY idx_services_created_by (created_by),
    CONSTRAINT fk_services_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE staff (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    role VARCHAR(50) NOT NULL,
    specialization TEXT DEFAULT '[]',
    commission DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    total_services_completed INT NOT NULL DEFAULT 0,
    total_revenue DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    average_rating DECIMAL(3,2) NOT NULL DEFAULT 0.00,
    total_appointments INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    user_id INT DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY staff_user_id_unique (user_id),
    FULLTEXT KEY idx_staff_name_search (name),
    KEY idx_staff_is_active (is_active),
    CONSTRAINT fk_staff_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE appointments (
    id INT NOT NULL AUTO_INCREMENT,
    customer_id INT NOT NULL,
    service_id INT DEFAULT NULL,
    staff_id INT NOT NULL,
    booking_date DATE NOT NULL,
    slot_time VARCHAR(5) NOT NULL,
    status ENUM('scheduled', 'completed', 'cancelled', 'no-show') NOT NULL DEFAULT 'scheduled',
    duration INT DEFAULT NULL,
    notes VARCHAR(300) DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_appointments_customer_booking (customer_id, booking_date),
    KEY idx_appointments_date_status (booking_date, status),
    KEY idx_appointments_staff_booking_slot (staff_id, booking_date, slot_time),
    CONSTRAINT fk_appointments_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_appointments_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_appointments_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE membership_plans (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    session_rule ENUM('fixed', 'unlimited') NOT NULL DEFAULT 'fixed',
    sessions_count INT DEFAULT NULL,
    validity_rule ENUM('duration', 'no_expiry') NOT NULL DEFAULT 'duration',
    validity_value INT DEFAULT NULL,
    validity_unit ENUM('Days', 'Weeks', 'Months', 'Years') DEFAULT NULL,
    scope_rule ENUM('all', 'specific') NOT NULL DEFAULT 'all',
    activities TEXT NOT NULL DEFAULT '[]',
    status ENUM('Active', 'Draft', 'Archived') NOT NULL DEFAULT 'Draft',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE customer_subscriptions (
    id INT NOT NULL AUTO_INCREMENT,
    customer_id INT NOT NULL,
    plan_id INT DEFAULT NULL,
    plan_name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE DEFAULT NULL,
    amount_paid DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    payment_method VARCHAR(30) NOT NULL DEFAULT 'Card',
    sessions_total INT NOT NULL DEFAULT 0,
    sessions_used INT NOT NULL DEFAULT 0,
    status ENUM('Active', 'Expired', 'Exhausted', 'Cancelled') NOT NULL DEFAULT 'Active',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_customer_subscriptions_customer (customer_id),
    KEY idx_customer_subscriptions_plan (plan_id),
    CONSTRAINT fk_customer_subscriptions_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_customer_subscriptions_plan FOREIGN KEY (plan_id) REFERENCES membership_plans(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE subscription_usages (
    id INT NOT NULL AUTO_INCREMENT,
    subscription_id INT NOT NULL,
    appointment_id INT DEFAULT NULL,
    service_name VARCHAR(150) NOT NULL,
    duration VARCHAR(20) DEFAULT NULL,
    consumed_on DATE NOT NULL,
    authorized_by VARCHAR(100) DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_subscription_usages_subscription (subscription_id),
    CONSTRAINT fk_subscription_usages_subscription FOREIGN KEY (subscription_id) REFERENCES customer_subscriptions(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE enquiries (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    description TEXT DEFAULT NULL,
    status ENUM('pending', 'converted') NOT NULL DEFAULT 'pending',
    converted_customer_id INT DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_enquiries_mobile (mobile),
    KEY idx_enquiries_status (status),
    CONSTRAINT fk_enquiries_customer FOREIGN KEY (converted_customer_id) REFERENCES customers(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE invoices (
    id INT NOT NULL AUTO_INCREMENT,
    customer_id INT DEFAULT NULL,
    guest_customer_name VARCHAR(100) DEFAULT NULL,
    guest_customer_mobile VARCHAR(20) DEFAULT NULL,
    booking_id INT DEFAULT NULL,
    invoice_number VARCHAR(20) DEFAULT NULL,
    amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    tax DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    discount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    final_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    payment_mode ENUM('UPI', 'Cash', 'Card', 'NetBanking', 'Cheque') NOT NULL,
    payment_status ENUM('pending', 'paid', 'partial') NOT NULL DEFAULT 'paid',
    date DATE NOT NULL DEFAULT (CURRENT_DATE),
    notes VARCHAR(300) DEFAULT NULL,
    created_by INT DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY invoices_invoice_number_unique (invoice_number),
    KEY idx_invoices_customer_date (customer_id, date),
    KEY idx_invoices_date (date),
    KEY idx_invoices_invoice_number (invoice_number),
    CONSTRAINT fk_invoices_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_invoices_booking FOREIGN KEY (booking_id) REFERENCES appointments(id) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_invoices_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payments (
    id INT NOT NULL AUTO_INCREMENT,
    invoice_id INT NOT NULL,
    payment_mode ENUM('UPI', 'Cash', 'Card', 'NetBanking', 'Cheque') NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_payments_invoice (invoice_id),
    CONSTRAINT fk_payments_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE invoice_service_items (
    id INT NOT NULL AUTO_INCREMENT,
    invoice_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_invoice_service_items_invoice (invoice_id),
    CONSTRAINT fk_invoice_service_items_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE inventory (
    id INT NOT NULL AUTO_INCREMENT,
    product_name VARCHAR(150) NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    unit VARCHAR(20) NOT NULL DEFAULT 'pcs',
    supplier VARCHAR(150) DEFAULT NULL,
    cost_price DECIMAL(10,2) DEFAULT NULL,
    low_stock_threshold INT NOT NULL DEFAULT 10,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY inventory_product_name_unique (product_name),
    FULLTEXT KEY idx_inventory_search (product_name),
    KEY idx_inventory_quantity (quantity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE staff_attendances (
    id INT NOT NULL AUTO_INCREMENT,
    staff_id INT NOT NULL,
    date DATE NOT NULL,
    status ENUM('present', 'absent', 'half-day', 'leave') NOT NULL,
    check_in VARCHAR(5) DEFAULT NULL,
    check_out VARCHAR(5) DEFAULT NULL,
    approval_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    notes VARCHAR(200) DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY staff_attendances_staff_date_unique (staff_id, date),
    CONSTRAINT fk_staff_attendances_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE customer_service_history (
    customer_id INT NOT NULL,
    invoice_id INT NOT NULL,
    PRIMARY KEY (customer_id, invoice_id),
    CONSTRAINT fk_customer_service_history_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_customer_service_history_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE service_providers (
    service_id INT NOT NULL,
    staff_id INT NOT NULL,
    PRIMARY KEY (service_id, staff_id),
    CONSTRAINT fk_service_providers_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_service_providers_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE membership_settings (
    id INT NOT NULL AUTO_INCREMENT,
    deduct_on_no_show TINYINT(1) NOT NULL DEFAULT 1,
    deduct_trigger ENUM('completion', 'booking') NOT NULL DEFAULT 'completion',
    block_non_covered_activities TINYINT(1) NOT NULL DEFAULT 0,
    refund_policy_note TEXT DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional seed data for default membership setting
INSERT INTO membership_settings (deduct_on_no_show, deduct_trigger, block_non_covered_activities, refund_policy_note, is_active)
VALUES (1, 'completion', 0, 'Refunds are processed according to business policy.', 1)
ON DUPLICATE KEY UPDATE
    deduct_on_no_show = VALUES(deduct_on_no_show),
    deduct_trigger = VALUES(deduct_trigger),
    block_non_covered_activities = VALUES(block_non_covered_activities),
    refund_policy_note = VALUES(refund_policy_note),
    is_active = VALUES(is_active);
