-- Enable pg_trgm for fast case-insensitive partial text search (ILIKE '%...%')
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- B-tree composite & filter indexes for analytics and filtered directory queries
CREATE INDEX IF NOT EXISTS "Candidate_stateId_name_idx" ON "Candidate"("stateId", "name");
CREATE INDEX IF NOT EXISTS "Candidate_education_idx" ON "Candidate"("education");
CREATE INDEX IF NOT EXISTS "Election_year_type_idx" ON "Election"("year", "type");
CREATE INDEX IF NOT EXISTS "Election_stateId_year_idx" ON "Election"("stateId", "year");
CREATE INDEX IF NOT EXISTS "ElectionResult_electionId_constituencyId_idx" ON "ElectionResult"("electionId", "constituencyId");
CREATE INDEX IF NOT EXISTS "ElectionResult_candidateId_createdAt_idx" ON "ElectionResult"("candidateId", "createdAt");
CREATE INDEX IF NOT EXISTS "ElectionResult_partyId_position_idx" ON "ElectionResult"("partyId", "position");

-- GIN trigram indexes for fast ILIKE partial matching across search entities
CREATE INDEX IF NOT EXISTS "Candidate_name_trgm_idx" ON "Candidate" USING gin ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Candidate_normalizedName_trgm_idx" ON "Candidate" USING gin ("normalizedName" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Constituency_name_trgm_idx" ON "Constituency" USING gin ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Party_abbreviation_trgm_idx" ON "Party" USING gin ("abbreviation" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Party_name_trgm_idx" ON "Party" USING gin ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "State_name_trgm_idx" ON "State" USING gin ("name" gin_trgm_ops);
