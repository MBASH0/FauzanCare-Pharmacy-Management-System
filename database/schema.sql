-- =============================================================================
-- MediCare Pharmacy Management System (PMS)
-- Production PostgreSQL Database Schema (Normalized, DDL, Constraints, Indexes)
-- Compatible with PostgreSQL 13+ (RDS, Supabase, Neon, Cloud SQL)
-- =============================================================================

-- Enable UUID extension if available
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ROLES & PERMISSIONS
CREATE TABLE IF NOT EXISTS roles (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS permissions (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    module VARCHAR(50) NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id VARCHAR(50) REFERENCES roles(id) ON DELETE CASCADE,
    permission_id VARCHAR(100) REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- 2. USERS
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL REFERENCES roles(id),
    phone VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. CATEGORIES & MANUFACTURERS
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS manufacturers (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    country VARCHAR(100),
    contact_email VARCHAR(150),
    contact_phone VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. SUPPLIERS
CREATE TABLE IF NOT EXISTS suppliers (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    company_name VARCHAR(200) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(150),
    address TEXT,
    contact_person VARCHAR(150),
    tax_number VARCHAR(100),
    outstanding_balance NUMERIC(15, 2) DEFAULT 0.00,
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. MEDICINES
CREATE TABLE IF NOT EXISTS medicines (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    generic_name VARCHAR(200) NOT NULL,
    brand_name VARCHAR(200),
    category_id VARCHAR(50) REFERENCES categories(id) ON DELETE SET NULL,
    dosage_form VARCHAR(100) NOT NULL, -- Tablet, Syrup, Capsule, Injection, Ointment, Suspension, Drops, Inhaler
    strength VARCHAR(100) NOT NULL,    -- 500mg, 10ml, 250mg/5ml, etc.
    manufacturer_id VARCHAR(50) REFERENCES manufacturers(id) ON DELETE SET NULL,
    supplier_id VARCHAR(50) REFERENCES suppliers(id) ON DELETE SET NULL,
    barcode VARCHAR(100) UNIQUE,
    sku VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    purchase_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    selling_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    tax_rate NUMERIC(5, 2) DEFAULT 0.00,
    reorder_level INTEGER NOT NULL DEFAULT 10,
    current_quantity INTEGER NOT NULL DEFAULT 0,
    prescription_required BOOLEAN DEFAULT FALSE,
    image_url TEXT,
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DISCONTINUED', 'OUT_OF_STOCK')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. BATCHES (First Expiry, First Out - FEFO Core)
CREATE TABLE IF NOT EXISTS batches (
    id VARCHAR(50) PRIMARY KEY,
    batch_number VARCHAR(100) NOT NULL,
    medicine_id VARCHAR(50) NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
    supplier_id VARCHAR(50) REFERENCES suppliers(id) ON DELETE SET NULL,
    purchase_order_id VARCHAR(50),
    manufacturing_date DATE,
    expiry_date DATE NOT NULL,
    purchase_price NUMERIC(12, 2) NOT NULL,
    selling_price NUMERIC(12, 2) NOT NULL,
    quantity_received INTEGER NOT NULL CHECK (quantity_received >= 0),
    quantity_remaining INTEGER NOT NULL CHECK (quantity_remaining >= 0),
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DEPLETED', 'EXPIRED', 'QUARANTINED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_batch_per_medicine UNIQUE (batch_number, medicine_id)
);

-- 7. INVENTORY TRANSACTIONS (Immutable Ledger)
CREATE TABLE IF NOT EXISTS inventory_transactions (
    id VARCHAR(50) PRIMARY KEY,
    medicine_id VARCHAR(50) NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
    batch_id VARCHAR(50) REFERENCES batches(id) ON DELETE SET NULL,
    transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('PURCHASE_RECEIPT', 'SALE_DISPATCH', 'SALE_RETURN', 'DAMAGED_DISCARD', 'EXPIRED_DISCARD', 'STOCK_ADJUSTMENT_ADD', 'STOCK_ADJUSTMENT_SUBTRACT')),
    quantity INTEGER NOT NULL,
    previous_quantity INTEGER NOT NULL,
    new_quantity INTEGER NOT NULL,
    reference_id VARCHAR(100), -- Sale ID, PO ID, or Return ID
    notes TEXT,
    user_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(150),
    address TEXT,
    outstanding_balance NUMERIC(15, 2) DEFAULT 0.00,
    loyalty_points INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. PRESCRIPTIONS
CREATE TABLE IF NOT EXISTS prescriptions (
    id VARCHAR(50) PRIMARY KEY,
    prescription_number VARCHAR(100) NOT NULL UNIQUE,
    customer_id VARCHAR(50) REFERENCES customers(id) ON DELETE SET NULL,
    patient_name VARCHAR(150) NOT NULL,
    patient_contact VARCHAR(50),
    doctor_name VARCHAR(150) NOT NULL,
    doctor_license_number VARCHAR(100),
    hospital_clinic VARCHAR(200),
    prescription_date DATE NOT NULL,
    status VARCHAR(30) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PARTIALLY_FULFILLED', 'FULFILLED', 'CANCELLED')),
    pharmacist_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS prescription_items (
    id VARCHAR(50) PRIMARY KEY,
    prescription_id VARCHAR(50) NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
    medicine_id VARCHAR(50) NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
    dosage VARCHAR(100) NOT NULL,
    frequency VARCHAR(100) NOT NULL,
    duration VARCHAR(100) NOT NULL,
    quantity_prescribed INTEGER NOT NULL CHECK (quantity_prescribed > 0),
    quantity_dispensed INTEGER NOT NULL DEFAULT 0 CHECK (quantity_dispensed >= 0),
    instructions TEXT
);

-- 10. SALES & SALE ITEMS
CREATE TABLE IF NOT EXISTS sales (
    id VARCHAR(50) PRIMARY KEY,
    receipt_number VARCHAR(100) NOT NULL UNIQUE,
    customer_id VARCHAR(50) REFERENCES customers(id) ON DELETE SET NULL,
    prescription_id VARCHAR(50) REFERENCES prescriptions(id) ON DELETE SET NULL,
    cashier_id VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    subtotal NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    tax_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    amount_paid NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    change_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    payment_method VARCHAR(50) NOT NULL CHECK (payment_method IN ('CASH', 'CARD', 'BANK_TRANSFER', 'POS', 'CREDIT', 'SPLIT')),
    payment_status VARCHAR(30) NOT NULL DEFAULT 'PAID' CHECK (payment_status IN ('PAID', 'PARTIAL', 'CREDIT', 'REFUNDED')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sale_items (
    id VARCHAR(50) PRIMARY KEY,
    sale_id VARCHAR(50) NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    medicine_id VARCHAR(50) NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
    batch_id VARCHAR(50) REFERENCES batches(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) NOT NULL,
    unit_cost NUMERIC(12, 2) NOT NULL,
    discount_amount NUMERIC(12, 2) DEFAULT 0.00,
    tax_amount NUMERIC(12, 2) DEFAULT 0.00,
    total_price NUMERIC(12, 2) NOT NULL
);

-- 11. RETURNS & REFUNDS
CREATE TABLE IF NOT EXISTS returns (
    id VARCHAR(50) PRIMARY KEY,
    return_number VARCHAR(100) NOT NULL UNIQUE,
    original_sale_id VARCHAR(50) NOT NULL REFERENCES sales(id) ON DELETE RESTRICT,
    customer_id VARCHAR(50) REFERENCES customers(id) ON DELETE SET NULL,
    processed_by VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    total_refund_amount NUMERIC(15, 2) NOT NULL,
    refund_method VARCHAR(50) NOT NULL CHECK (refund_method IN ('CASH', 'BANK_TRANSFER', 'STORE_CREDIT')),
    reason TEXT NOT NULL,
    restock_status VARCHAR(30) DEFAULT 'RESTOCKED' CHECK (restock_status IN ('RESTOCKED', 'DISCARDED_DAMAGED', 'QUARANTINED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS return_items (
    id VARCHAR(50) PRIMARY KEY,
    return_id VARCHAR(50) NOT NULL REFERENCES returns(id) ON DELETE CASCADE,
    sale_item_id VARCHAR(50) NOT NULL REFERENCES sale_items(id) ON DELETE RESTRICT,
    medicine_id VARCHAR(50) NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
    batch_id VARCHAR(50) REFERENCES batches(id) ON DELETE RESTRICT,
    quantity_returned INTEGER NOT NULL CHECK (quantity_returned > 0),
    unit_refund_price NUMERIC(12, 2) NOT NULL,
    total_refund_amount NUMERIC(12, 2) NOT NULL
);

-- 12. PURCHASE ORDERS & ITEMS
CREATE TABLE IF NOT EXISTS purchase_orders (
    id VARCHAR(50) PRIMARY KEY,
    po_number VARCHAR(100) NOT NULL UNIQUE,
    supplier_id VARCHAR(50) NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    created_by VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED')),
    subtotal NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    tax_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    amount_paid NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    expected_delivery_date DATE,
    received_date TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS purchase_items (
    id VARCHAR(50) PRIMARY KEY,
    purchase_order_id VARCHAR(50) NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    medicine_id VARCHAR(50) NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
    quantity_ordered INTEGER NOT NULL CHECK (quantity_ordered > 0),
    quantity_received INTEGER NOT NULL DEFAULT 0 CHECK (quantity_received >= 0),
    unit_purchase_price NUMERIC(12, 2) NOT NULL,
    total_price NUMERIC(12, 2) NOT NULL,
    batch_number VARCHAR(100),
    expiry_date DATE
);

-- 13. PAYMENTS (Customer Inflow & Supplier Outflow)
CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(50) PRIMARY KEY,
    payment_number VARCHAR(100) NOT NULL UNIQUE,
    type VARCHAR(30) NOT NULL CHECK (type IN ('CUSTOMER_RECEIPT', 'SUPPLIER_PAYMENT', 'EXPENSE_PAYMENT', 'SALE_PAYMENT')),
    reference_id VARCHAR(100), -- Sale ID, PO ID, or Expense ID
    customer_id VARCHAR(50) REFERENCES customers(id) ON DELETE SET NULL,
    supplier_id VARCHAR(50) REFERENCES suppliers(id) ON DELETE SET NULL,
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(50) NOT NULL CHECK (payment_method IN ('CASH', 'CARD', 'BANK_TRANSFER', 'CHEQUE', 'POS')),
    payment_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    processed_by VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT
);

-- 14. EXPENSES
CREATE TABLE IF NOT EXISTS expenses (
    id VARCHAR(50) PRIMARY KEY,
    expense_number VARCHAR(100) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL, -- Rent, Utilities, Salaries, Logistics, Maintenance, Licensing, Miscellaneous
    title VARCHAR(200) NOT NULL,
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    expense_date DATE NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    paid_to VARCHAR(150),
    recorded_by VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    receipt_url TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 15. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(50) PRIMARY KEY,
    type VARCHAR(50) NOT NULL CHECK (type IN ('LOW_STOCK', 'EXPIRED_MEDICINE', 'EXPIRING_SOON', 'PENDING_PRESCRIPTION', 'PENDING_PO', 'SUPPLIER_PAYMENT_DUE', 'CUSTOMER_PAYMENT_OVERDUE', 'SYSTEM_ALERT')),
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'INFO' CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL', 'SUCCESS')),
    is_read BOOLEAN DEFAULT FALSE,
    target_role VARCHAR(50),
    reference_link VARCHAR(200),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 16. AUDIT LOGS (Immutable)
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    user_name VARCHAR(150) NOT NULL,
    user_role VARCHAR(50) NOT NULL,
    action VARCHAR(100) NOT NULL, -- LOGIN, LOGOUT, MEDICINE_CREATE, PRICE_CHANGE, SALE_COMPLETED, RETURN_PROCESSED, STOCK_ADJUSTMENT, USER_UPDATE
    entity_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100),
    previous_value JSONB,
    new_value JSONB,
    ip_address VARCHAR(100),
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 17. SYSTEM SETTINGS
CREATE TABLE IF NOT EXISTS system_settings (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- INDEXES FOR MAXIMUM QUERY PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_medicines_name ON medicines (name);
CREATE INDEX IF NOT EXISTS idx_medicines_generic_name ON medicines (generic_name);
CREATE INDEX IF NOT EXISTS idx_medicines_barcode ON medicines (barcode);
CREATE INDEX IF NOT EXISTS idx_medicines_sku ON medicines (sku);
CREATE INDEX IF NOT EXISTS idx_medicines_category ON medicines (category_id);
CREATE INDEX IF NOT EXISTS idx_batches_expiry ON batches (expiry_date ASC, quantity_remaining);
CREATE INDEX IF NOT EXISTS idx_batches_medicine ON batches (medicine_id);
CREATE INDEX IF NOT EXISTS idx_sales_created ON sales (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_receipt ON sales (receipt_number);
CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON prescriptions (status);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions ON inventory_transactions (created_at DESC);
