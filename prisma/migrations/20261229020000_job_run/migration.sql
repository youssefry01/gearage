-- When the frequent jobs last started, so ordinary visits can run them when the schedule is late (ADR 0007).
CREATE TABLE "job_run" (
    "cadence" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_run_pkey" PRIMARY KEY ("cadence")
);
