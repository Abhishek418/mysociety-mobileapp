-- ============================================
-- MySociety Schema V2 — Payment Approval & Admin Controls
-- Run this AFTER schema.sql in your Supabase SQL Editor
-- ============================================

-- ============================================
-- 1. MAINTENANCE CONFIG TABLE
-- Admin-configurable monthly maintenance amount
-- ============================================
CREATE TABLE public.maintenance_config (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL CHECK (year >= 2020),
  amount NUMERIC(10, 2) NOT NULL DEFAULT 4500,
  due_date INTEGER NOT NULL DEFAULT 7 CHECK (due_date BETWEEN 1 AND 28),
  set_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(month, year)
);

ALTER TABLE public.maintenance_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Config viewable by authenticated users"
  ON public.maintenance_config FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert config"
  ON public.maintenance_config FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

CREATE POLICY "Admins can update config"
  ON public.maintenance_config FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

-- ============================================
-- 2. PAYMENT SUBMISSIONS TABLE
-- User submits payment proof, admin approves/rejects
-- ============================================
CREATE TABLE public.payment_submissions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  maintenance_id UUID REFERENCES public.maintenance(id) ON DELETE CASCADE,
  submitted_by UUID REFERENCES public.profiles(id),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  screenshot_url TEXT NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.payment_submissions ENABLE ROW LEVEL SECURITY;

-- All authenticated can view submissions
CREATE POLICY "Submissions viewable by authenticated users"
  ON public.payment_submissions FOR SELECT
  TO authenticated
  USING (true);

-- Users can insert their own submissions
CREATE POLICY "Users can submit payments"
  ON public.payment_submissions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = submitted_by);

-- Only admins can update submissions (approve/reject)
CREATE POLICY "Admins can update submissions"
  ON public.payment_submissions FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

-- ============================================
-- 3. ADD is_distributed TO EXPENSES
-- ============================================
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS is_distributed BOOLEAN DEFAULT false;

-- ============================================
-- 4. UPDATE MAINTENANCE STATUS POLICY
-- Allow users to have their maintenance marked paid via payment approval
-- The admin approval flow will update maintenance.status
-- ============================================

-- ============================================
-- 5. INDEXES
-- ============================================
CREATE INDEX idx_payment_submissions_maintenance ON public.payment_submissions(maintenance_id);
CREATE INDEX idx_payment_submissions_status ON public.payment_submissions(status);
CREATE INDEX idx_maintenance_config_month_year ON public.maintenance_config(month, year);
