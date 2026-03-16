-- ============================================
-- MySociety Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. PROFILES TABLE
-- ============================================
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  flat_number VARCHAR(10) NOT NULL UNIQUE,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(15),
  role VARCHAR(10) NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Everyone can read all profiles
CREATE POLICY "Profiles are viewable by authenticated users"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

-- Users can update their own profile
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- Allow insert during signup (service_role or the user themselves)
CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- ============================================
-- 2. EXPENSES TABLE
-- ============================================
CREATE TABLE public.expenses (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  category VARCHAR(20) NOT NULL DEFAULT 'other',
  description TEXT,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  receipt_url TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view expenses
CREATE POLICY "Expenses are viewable by authenticated users"
  ON public.expenses FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can insert expenses
CREATE POLICY "Admins can insert expenses"
  ON public.expenses FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

-- Only admins can update expenses
CREATE POLICY "Admins can update expenses"
  ON public.expenses FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

-- Only admins can delete expenses
CREATE POLICY "Admins can delete expenses"
  ON public.expenses FOR DELETE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

-- ============================================
-- 3. MAINTENANCE TABLE
-- ============================================
CREATE TABLE public.maintenance (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  flat_number VARCHAR(10) NOT NULL,
  resident_name VARCHAR(100),
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL CHECK (year >= 2020),
  amount NUMERIC(10, 2) NOT NULL DEFAULT 4500,
  status VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  paid_at TIMESTAMPTZ,
  marked_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
  -- NOTE: No UNIQUE(flat_number, month, year) — multiple rows per flat per month
  -- are expected (base fee + distributed expense surcharges as separate line items)
);

ALTER TABLE public.maintenance ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view all maintenance records
CREATE POLICY "Maintenance viewable by authenticated users"
  ON public.maintenance FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can insert maintenance records
CREATE POLICY "Admins can insert maintenance"
  ON public.maintenance FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

-- Only admins can update maintenance records (mark as paid)
CREATE POLICY "Admins can update maintenance"
  ON public.maintenance FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

-- ============================================
-- 4. SOCIETY FUND TABLE
-- ============================================
CREATE TABLE public.society_fund (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.society_fund ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view fund
CREATE POLICY "Fund viewable by authenticated users"
  ON public.society_fund FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can update fund
CREATE POLICY "Admins can update fund"
  ON public.society_fund FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

-- ============================================
-- 5. SEED DATA
-- ============================================

-- Insert initial fund record
INSERT INTO public.society_fund (balance) VALUES (450000);

-- ============================================
-- 6. STORAGE BUCKET (run separately in Storage settings)
-- ============================================
-- Create a bucket called 'receipts' in Supabase Dashboard > Storage
-- Set it to public or add RLS policies as needed

-- ============================================
-- 7. INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX idx_expenses_date ON public.expenses(expense_date DESC);
CREATE INDEX idx_expenses_category ON public.expenses(category);
CREATE INDEX idx_maintenance_month_year ON public.maintenance(month, year);
CREATE INDEX idx_maintenance_flat ON public.maintenance(flat_number);
CREATE INDEX idx_maintenance_status ON public.maintenance(status);
