# QuickJobs MVP – Redis + BullMQ Technical Brief

## Objective

Use Redis + BullMQ for background jobs and notifications in the MVP.

PostgreSQL remains the source of truth for all business data.  
Redis is only for queueing and background processing.

---

## Why We Are Using Redis + BullMQ

We need the API to stay fast and not block while doing background work.

Typical flow:

1. Customer creates a job
2. API saves the job in PostgreSQL
3. API pushes a queue job to BullMQ
4. Worker processes the queue job
5. Worker finds matching traders
6. Worker sends notifications
7. Worker logs success/failure and retries if needed

This keeps request handling clean and is close to a production setup.

---

## Core Rule

- **PostgreSQL** = permanent data / source of truth
- **Redis + BullMQ** = background jobs, retries, delayed processing

Do not store core business state in Redis.

---

## What BullMQ Should Handle in MVP

### Queue jobs to implement
- `job.created`
- `notify.traders`

### Initial use case
When a customer posts a new job:

- save the job in PostgreSQL
- enqueue a BullMQ job with `jobId`
- worker loads the job from PostgreSQL
- worker runs matching logic
- worker sends notifications to matched traders

---

## Suggested Architecture

### API service
Responsibilities:
- validate request
- save records to PostgreSQL
- enqueue BullMQ jobs

### Worker service
Responsibilities:
- consume BullMQ jobs
- fetch required data from PostgreSQL
- run matching
- send notifications
- retry failed jobs

---

## BullMQ Setup

Use:

- one Redis instance
- one BullMQ queue for MVP, for example: `jobs`
- one worker process
- one queue scheduler / delayed jobs support if needed

Suggested job names:
- `job.created`
- `notify.traders`

Example queue payload:

```json
{
  "jobId": "uuid-here"
}