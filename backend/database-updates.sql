-- Run this once in your estatehub database before using property rejection reasons.
ALTER TABLE properties ADD COLUMN rejectionReason TEXT NULL;
