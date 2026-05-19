-- Migration: Add 'type' column to schedule_requirements and back-fill data
-- Run this if you are updating an existing database.

ALTER TABLE schedule_requirements 
ADD COLUMN type VARCHAR(50);

-- Back-fill existing data based on field patterns
UPDATE schedule_requirements SET type = 'ZONE_SHIFT_STAFFING' WHERE zone_id IS NOT NULL AND shift_id IS NOT NULL;
UPDATE schedule_requirements SET type = 'ZONE_STAFFING' WHERE zone_id IS NOT NULL AND shift_id IS NULL AND type IS NULL;
UPDATE schedule_requirements SET type = 'SHIFT_STAFFING' WHERE shift_id IS NOT NULL AND zone_id IS NULL AND type IS NULL;
UPDATE schedule_requirements SET type = 'POSITION_QUOTA' WHERE position_id IS NOT NULL AND type IS NULL;
UPDATE schedule_requirements SET type = 'SPECIAL_DATE' WHERE specific_date IS NOT NULL AND type IS NULL;
UPDATE schedule_requirements SET type = 'HOLIDAY_OVERRIDE' WHERE day_type IN ('HOLIDAY', 'WEEKEND') AND type IS NULL;
UPDATE schedule_requirements SET type = 'BRANCH_DEFAULT' WHERE type IS NULL;
