-- =============================================================================
-- MediCare Pharmacy Management System (PMS)
-- Seed Data for PostgreSQL
-- =============================================================================

-- Roles
INSERT INTO roles (id, name, description) VALUES
('ADMIN', 'Administrator', 'Full system access, user management, and audit logs'),
('MANAGER', 'Pharmacy Manager', 'Inventory, sales, suppliers, purchasing, and financial oversight'),
('PHARMACIST', 'Pharmacist', 'Prescription fulfillment, medicine dispensing, POS, and customer care'),
('CASHIER', 'Cashier', 'Point of sale, sales transaction, receipt printing, and customer handling'),
('INVENTORY_MANAGER', 'Inventory Manager', 'Stock management, purchase orders, batch tracking, and supplier coordination')
ON CONFLICT (id) DO NOTHING;

-- Initial Users (Password: Admin@123 for all demo users, bcrypt hashed)
-- Hash below corresponds to '$2a$10$wE99J58k771yFhC5Cq66feF75l7uG25q8y1w5V.Wd4W649w2qDkC6' (or generated standard)
INSERT INTO users (id, full_name, username, email, password_hash, role, phone, status) VALUES
('usr_admin_01', 'Dr. Sarah Jenkins', 'admin', 'admin@medicare-pms.local', '$2a$10$wE99J58k771yFhC5Cq66feF75l7uG25q8y1w5V.Wd4W649w2qDkC6', 'ADMIN', '+234 802 123 4567', 'ACTIVE'),
('usr_mgr_01', 'David Okonjo', 'manager', 'manager@medicare-pms.local', '$2a$10$wE99J58k771yFhC5Cq66feF75l7uG25q8y1w5V.Wd4W649w2qDkC6', 'MANAGER', '+234 803 234 5678', 'ACTIVE'),
('usr_pharm_01', 'Pharm. Amara Nnamdi', 'pharmacist', 'amara@medicare-pms.local', '$2a$10$wE99J58k771yFhC5Cq66feF75l7uG25q8y1w5V.Wd4W649w2qDkC6', 'PHARMACIST', '+234 805 345 6789', 'ACTIVE'),
('usr_cashier_01', 'Tunde Adeleke', 'cashier', 'cashier@medicare-pms.local', '$2a$10$wE99J58k771yFhC5Cq66feF75l7uG25q8y1w5V.Wd4W649w2qDkC6', 'CASHIER', '+234 807 456 7890', 'ACTIVE'),
('usr_inv_01', 'Blessing Bello', 'inventory', 'inventory@medicare-pms.local', '$2a$10$wE99J58k771yFhC5Cq66feF75l7uG25q8y1w5V.Wd4W649w2qDkC6', 'INVENTORY_MANAGER', '+234 809 567 8901', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

-- Categories
INSERT INTO categories (id, name, description) VALUES
('cat_antibiotics', 'Antibiotics', 'Antimicrobial medications for bacterial infections'),
('cat_analgesics', 'Analgesics & Antipyretics', 'Pain relief, inflammation reduction, and fever management'),
('cat_cardio', 'Cardiovascular & Hypertensive', 'Blood pressure, heart rhythm, and cholesterol regulators'),
('cat_antidiabetic', 'Antidiabetic & Metabolic', 'Blood glucose regulators and metabolic support'),
('cat_antimalarial', 'Antimalarial', 'Prevention and treatment of malaria parasites'),
('cat_respiratory', 'Respiratory & Allergy', 'Bronchodilators, antihistamines, and cough syrups'),
('cat_gastro', 'Gastrointestinal', 'Antacids, proton pump inhibitors, and antiemetics'),
('cat_vitamins', 'Vitamins & Supplements', 'Nutritional supplements, multivitamins, and minerals')
ON CONFLICT (id) DO NOTHING;

-- Manufacturers
INSERT INTO manufacturers (id, name, country, contact_email) VALUES
('mfr_gsk', 'GlaxoSmithKline (GSK)', 'United Kingdom', 'info@gsk.com'),
('mfr_pfizer', 'Pfizer Global Pharmaceuticals', 'United States', 'contact@pfizer.com'),
('mfr_fidson', 'Fidson Healthcare Plc', 'Nigeria', 'care@fidson.com'),
('mfr_emzor', 'Emzor Pharmaceutical Industries', 'Nigeria', 'support@emzorpharma.com'),
('mfr_sanofi', 'Sanofi Aventis', 'France', 'services@sanofi.com'),
('mfr_novartis', 'Novartis Pharma AG', 'Switzerland', 'pharma@novartis.com')
ON CONFLICT (id) DO NOTHING;

-- Suppliers
INSERT INTO suppliers (id, name, company_name, phone, email, address, contact_person, outstanding_balance) VALUES
('sup_prime', 'Prime Med Supply Ltd', 'Prime Medical Distribution Ltd', '+234 803 111 2233', 'orders@primemed.ng', 'Plot 14 Commercial Ave, Ikeja, Lagos', 'Alhaji Musa Garba', 450000.00),
('sup_healthlink', 'HealthLink Pharma Wholesalers', 'HealthLink Diagnostics & Logistics', '+234 802 333 4455', 'sales@healthlink.ng', '28 Broad Street, Marina, Lagos', 'Mrs. Folake Adeyemi', 120000.00),
('sup_apex', 'Apex Medical Solutions', 'Apex Healthcare Supplies Ltd', '+234 809 777 8899', 'supply@apexmed.ng', '45 Garki Business District, Abuja', 'Dr. Kenneth Eze', 0.00)
ON CONFLICT (id) DO NOTHING;

-- Customers
INSERT INTO customers (id, full_name, phone, email, address, outstanding_balance, loyalty_points) VALUES
('cust_01', 'Chief Emmanuel Nwosu', '+234 803 765 4321', 'enwosu@gmail.com', '12 Victoria Island Crescent, Lagos', 15000.00, 180),
('cust_02', 'Hajiya Fatima Bello', '+234 802 987 6543', 'fatima.bello@yahoo.com', '5 Maitama Avenue, Abuja', 0.00, 420),
('cust_03', 'Engr. Babatunde Raji', '+234 805 123 9876', 'tunde.raji@outlook.com', '8 Lekki Phase 1, Lagos', 0.00, 95),
('cust_04', 'Dr. Grace Akpan', '+234 807 654 3210', 'grace.akpan@clinic.ng', '19 University Road, Ibadan', 4500.00, 310)
ON CONFLICT (id) DO NOTHING;

-- System Settings
INSERT INTO system_settings (key, value, category, description) VALUES
('app_name', 'MediCare Pharmacy Management System', 'general', 'Official application name'),
('pharmacy_name', 'MediCare Central Pharmacy & Supermart', 'company', 'Business name on receipts and invoices'),
('pharmacy_address', 'Suite 10-12, Healthcare Plaza, Victoria Island, Lagos, Nigeria', 'company', 'Address shown on printed receipts'),
('pharmacy_phone', '+234 800 633 42273', 'company', 'Customer helpline on receipts'),
('pharmacy_email', 'contact@medicarepharmacy.ng', 'company', 'Official support email'),
('currency_symbol', '₦', 'financial', 'Primary currency symbol'),
('currency_code', 'NGN', 'financial', 'Three-letter currency code'),
('tax_rate', '7.5', 'financial', 'Standard Value Added Tax (VAT) percentage'),
('expiry_alert_days', '60', 'inventory', 'Days before expiry to trigger warning alerts'),
('receipt_footer', 'Thank you for choosing MediCare! Your health is our highest priority. Medicines sold in good condition are not returnable after 48 hours.', 'receipt', 'Footer notice on customer receipts')
ON CONFLICT (key) DO NOTHING;
