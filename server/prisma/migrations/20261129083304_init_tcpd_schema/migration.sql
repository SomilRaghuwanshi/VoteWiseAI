-- CreateTable
CREATE TABLE "State" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "State_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Constituency" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "stateId" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "seatNo" INTEGER,
    "type" TEXT,
    "delimId" INTEGER,
    "boundaryId" TEXT,
    "boundaryEdition" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Constituency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Party" (
    "id" TEXT NOT NULL,
    "abbreviation" TEXT NOT NULL,
    "name" TEXT,
    "isNational" BOOLEAN NOT NULL DEFAULT false,
    "colorHex" TEXT,
    "symbolUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Party_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Candidate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "stateId" TEXT,
    "currentPartyId" TEXT,
    "gender" TEXT,
    "education" TEXT,
    "totalAssets" DECIMAL(15,2),
    "liabilities" DECIMAL(15,2),
    "criminalCases" INTEGER NOT NULL DEFAULT 0,
    "attendancePct" DOUBLE PRECISION,
    "questionsAsked" INTEGER NOT NULL DEFAULT 0,
    "debatesCount" INTEGER NOT NULL DEFAULT 0,
    "aiSummary" TEXT,
    "profileImageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Candidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Election" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER,
    "type" TEXT NOT NULL,
    "assemblyNo" INTEGER NOT NULL DEFAULT 0,
    "pollNo" INTEGER NOT NULL DEFAULT 0,
    "stateId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Election_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ElectionResult" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "constituencyId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "partyId" TEXT NOT NULL,
    "votes" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "voteSharePct" DOUBLE PRECISION,
    "position" INTEGER,
    "resultStatus" TEXT,
    "resultIssue" TEXT,
    "resultNote" TEXT,
    "geometryStatus" TEXT,
    "boundaryId" TEXT,
    "boundaryEdition" TEXT,
    "joinStatus" TEXT,
    "sourceFile" TEXT,
    "sourceRow" INTEGER,
    "delimId" INTEGER,
    "undividedAp" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ElectionResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "State_name_key" ON "State"("name");

-- CreateIndex
CREATE UNIQUE INDEX "State_code_key" ON "State"("code");

-- CreateIndex
CREATE INDEX "State_name_idx" ON "State"("name");

-- CreateIndex
CREATE INDEX "Constituency_name_idx" ON "Constituency"("name");

-- CreateIndex
CREATE INDEX "Constituency_stateId_idx" ON "Constituency"("stateId");

-- CreateIndex
CREATE INDEX "Constituency_level_idx" ON "Constituency"("level");

-- CreateIndex
CREATE UNIQUE INDEX "Constituency_stateId_name_level_key" ON "Constituency"("stateId", "name", "level");

-- CreateIndex
CREATE UNIQUE INDEX "Party_abbreviation_key" ON "Party"("abbreviation");

-- CreateIndex
CREATE INDEX "Party_abbreviation_idx" ON "Party"("abbreviation");

-- CreateIndex
CREATE INDEX "Party_name_idx" ON "Party"("name");

-- CreateIndex
CREATE INDEX "Candidate_name_idx" ON "Candidate"("name");

-- CreateIndex
CREATE INDEX "Candidate_normalizedName_idx" ON "Candidate"("normalizedName");

-- CreateIndex
CREATE INDEX "Candidate_stateId_idx" ON "Candidate"("stateId");

-- CreateIndex
CREATE INDEX "Candidate_currentPartyId_idx" ON "Candidate"("currentPartyId");

-- CreateIndex
CREATE INDEX "Election_year_idx" ON "Election"("year");

-- CreateIndex
CREATE INDEX "Election_type_idx" ON "Election"("type");

-- CreateIndex
CREATE INDEX "Election_stateId_idx" ON "Election"("stateId");

-- CreateIndex
CREATE UNIQUE INDEX "Election_year_type_stateId_assemblyNo_pollNo_key" ON "Election"("year", "type", "stateId", "assemblyNo", "pollNo");

-- CreateIndex
CREATE INDEX "ElectionResult_electionId_idx" ON "ElectionResult"("electionId");

-- CreateIndex
CREATE INDEX "ElectionResult_constituencyId_idx" ON "ElectionResult"("constituencyId");

-- CreateIndex
CREATE INDEX "ElectionResult_candidateId_idx" ON "ElectionResult"("candidateId");

-- CreateIndex
CREATE INDEX "ElectionResult_partyId_idx" ON "ElectionResult"("partyId");

-- CreateIndex
CREATE INDEX "ElectionResult_votes_idx" ON "ElectionResult"("votes");

-- CreateIndex
CREATE INDEX "ElectionResult_position_idx" ON "ElectionResult"("position");

-- CreateIndex
CREATE INDEX "ElectionResult_resultStatus_idx" ON "ElectionResult"("resultStatus");

-- CreateIndex
CREATE UNIQUE INDEX "ElectionResult_electionId_constituencyId_candidateId_key" ON "ElectionResult"("electionId", "constituencyId", "candidateId");

-- AddForeignKey
ALTER TABLE "Constituency" ADD CONSTRAINT "Constituency_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "State"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Candidate" ADD CONSTRAINT "Candidate_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "State"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Candidate" ADD CONSTRAINT "Candidate_currentPartyId_fkey" FOREIGN KEY ("currentPartyId") REFERENCES "Party"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Election" ADD CONSTRAINT "Election_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "State"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElectionResult" ADD CONSTRAINT "ElectionResult_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElectionResult" ADD CONSTRAINT "ElectionResult_constituencyId_fkey" FOREIGN KEY ("constituencyId") REFERENCES "Constituency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElectionResult" ADD CONSTRAINT "ElectionResult_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElectionResult" ADD CONSTRAINT "ElectionResult_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "Party"("id") ON DELETE CASCADE ON UPDATE CASCADE;
