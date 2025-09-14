-- CreateTable
CREATE TABLE "PatentApplication" (
    "id" TEXT NOT NULL,
    "appNumber" TEXT NOT NULL,
    "filingDate" TIMESTAMP(3),
    "status" TEXT,
    "kind" TEXT,
    "titleJa" TEXT,
    "titleEn" TEXT,
    "abstractJa" TEXT,
    "abstractEn" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PatentApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Publication" (
    "pubNumber" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "pubDate" TIMESTAMP(3),
    "kind" TEXT,
    "docType" TEXT,

    CONSTRAINT "Publication_pkey" PRIMARY KEY ("pubNumber")
);

-- CreateTable
CREATE TABLE "Party" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameEn" TEXT,
    "type" TEXT NOT NULL,
    "jpoPartyCode" TEXT,

    CONSTRAINT "Party_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationParty" (
    "appId" TEXT NOT NULL,
    "partyId" TEXT NOT NULL,
    "role" TEXT NOT NULL,

    CONSTRAINT "ApplicationParty_pkey" PRIMARY KEY ("appId","partyId","role")
);

-- CreateTable
CREATE TABLE "IPC" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,

    CONSTRAINT "IPC_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationIPC" (
    "appId" TEXT NOT NULL,
    "ipcId" TEXT NOT NULL,
    "isMain" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ApplicationIPC_pkey" PRIMARY KEY ("appId","ipcId")
);

-- CreateTable
CREATE TABLE "FI" (
    "id" TEXT NOT NULL,
    "themeCode" TEXT NOT NULL,
    "fiCode" TEXT NOT NULL,

    CONSTRAINT "FI_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationFI" (
    "appId" TEXT NOT NULL,
    "fiId" TEXT NOT NULL,

    CONSTRAINT "ApplicationFI_pkey" PRIMARY KEY ("appId","fiId")
);

-- CreateTable
CREATE TABLE "FTerm" (
    "id" TEXT NOT NULL,
    "themeCode" TEXT NOT NULL,
    "facet" TEXT NOT NULL,
    "term" TEXT NOT NULL,

    CONSTRAINT "FTerm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationFTerm" (
    "appId" TEXT NOT NULL,
    "ftermId" TEXT NOT NULL,

    CONSTRAINT "ApplicationFTerm_pkey" PRIMARY KEY ("appId","ftermId")
);

-- CreateTable
CREATE TABLE "Citation" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "citedType" TEXT NOT NULL,
    "citedDocno" TEXT,
    "citedPubno" TEXT,
    "nplText" TEXT,
    "category" TEXT,

    CONSTRAINT "Citation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegalEvent" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "eventDate" TIMESTAMP(3),
    "eventCode" TEXT,
    "docCode" TEXT,
    "detailJson" JSONB,

    CONSTRAINT "LegalEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrialCase" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "caseNumber" TEXT,
    "type" TEXT,
    "stage" TEXT,
    "decisionDate" TIMESTAMP(3),
    "detailJson" JSONB,

    CONSTRAINT "TrialCase_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PatentApplication_appNumber_key" ON "PatentApplication"("appNumber");

-- CreateIndex
CREATE INDEX "PatentApplication_appNumber_idx" ON "PatentApplication"("appNumber");

-- CreateIndex
CREATE INDEX "PatentApplication_filingDate_idx" ON "PatentApplication"("filingDate");

-- CreateIndex
CREATE INDEX "PatentApplication_status_idx" ON "PatentApplication"("status");

-- CreateIndex
CREATE INDEX "Publication_appId_idx" ON "Publication"("appId");

-- CreateIndex
CREATE INDEX "Publication_pubDate_idx" ON "Publication"("pubDate");

-- CreateIndex
CREATE UNIQUE INDEX "Party_jpoPartyCode_key" ON "Party"("jpoPartyCode");

-- CreateIndex
CREATE INDEX "Party_name_idx" ON "Party"("name");

-- CreateIndex
CREATE INDEX "Party_jpoPartyCode_idx" ON "Party"("jpoPartyCode");

-- CreateIndex
CREATE INDEX "ApplicationParty_role_idx" ON "ApplicationParty"("role");

-- CreateIndex
CREATE UNIQUE INDEX "IPC_code_key" ON "IPC"("code");

-- CreateIndex
CREATE INDEX "IPC_code_idx" ON "IPC"("code");

-- CreateIndex
CREATE INDEX "ApplicationIPC_isMain_idx" ON "ApplicationIPC"("isMain");

-- CreateIndex
CREATE INDEX "FI_themeCode_idx" ON "FI"("themeCode");

-- CreateIndex
CREATE UNIQUE INDEX "FI_themeCode_fiCode_key" ON "FI"("themeCode", "fiCode");

-- CreateIndex
CREATE INDEX "FTerm_themeCode_idx" ON "FTerm"("themeCode");

-- CreateIndex
CREATE UNIQUE INDEX "FTerm_themeCode_facet_term_key" ON "FTerm"("themeCode", "facet", "term");

-- CreateIndex
CREATE INDEX "Citation_appId_idx" ON "Citation"("appId");

-- CreateIndex
CREATE INDEX "Citation_citedDocno_idx" ON "Citation"("citedDocno");

-- CreateIndex
CREATE INDEX "Citation_citedPubno_idx" ON "Citation"("citedPubno");

-- CreateIndex
CREATE INDEX "Citation_citedType_idx" ON "Citation"("citedType");

-- CreateIndex
CREATE INDEX "LegalEvent_appId_idx" ON "LegalEvent"("appId");

-- CreateIndex
CREATE INDEX "LegalEvent_eventCode_idx" ON "LegalEvent"("eventCode");

-- CreateIndex
CREATE INDEX "LegalEvent_eventDate_idx" ON "LegalEvent"("eventDate");

-- CreateIndex
CREATE INDEX "TrialCase_appId_idx" ON "TrialCase"("appId");

-- CreateIndex
CREATE INDEX "TrialCase_caseNumber_idx" ON "TrialCase"("caseNumber");

-- AddForeignKey
ALTER TABLE "Publication" ADD CONSTRAINT "Publication_appId_fkey" FOREIGN KEY ("appId") REFERENCES "PatentApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationParty" ADD CONSTRAINT "ApplicationParty_appId_fkey" FOREIGN KEY ("appId") REFERENCES "PatentApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationParty" ADD CONSTRAINT "ApplicationParty_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "Party"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationIPC" ADD CONSTRAINT "ApplicationIPC_appId_fkey" FOREIGN KEY ("appId") REFERENCES "PatentApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationIPC" ADD CONSTRAINT "ApplicationIPC_ipcId_fkey" FOREIGN KEY ("ipcId") REFERENCES "IPC"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationFI" ADD CONSTRAINT "ApplicationFI_appId_fkey" FOREIGN KEY ("appId") REFERENCES "PatentApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationFI" ADD CONSTRAINT "ApplicationFI_fiId_fkey" FOREIGN KEY ("fiId") REFERENCES "FI"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationFTerm" ADD CONSTRAINT "ApplicationFTerm_appId_fkey" FOREIGN KEY ("appId") REFERENCES "PatentApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationFTerm" ADD CONSTRAINT "ApplicationFTerm_ftermId_fkey" FOREIGN KEY ("ftermId") REFERENCES "FTerm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Citation" ADD CONSTRAINT "Citation_appId_fkey" FOREIGN KEY ("appId") REFERENCES "PatentApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LegalEvent" ADD CONSTRAINT "LegalEvent_appId_fkey" FOREIGN KEY ("appId") REFERENCES "PatentApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrialCase" ADD CONSTRAINT "TrialCase_appId_fkey" FOREIGN KEY ("appId") REFERENCES "PatentApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;
