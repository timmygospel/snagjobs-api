# QuickJobs API – MVP Project Breakdown

Version: 1.0  
Project: QuickJobs  
Goal: Build the backend API for a marketplace where customers can post small trade jobs under £50 and nearby traders can accept them.

---

# 1. MVP Goal

The goal of this MVP is to validate the marketplace concept.

The platform must allow:

Customers to:
- sign in
- post small jobs under £50
- message the trader
- mark job complete
- leave a review

Traders to:
- sign in
- define service area
- receive matching jobs
- accept jobs
- message the customer

The system must:
- match jobs with nearby traders
- prevent multiple traders accepting the same job
- allow messaging between both parties
- store reviews and ratings

---

# 2. Technical Requirements


- all FUNCTIONS SHOULD HAVE COMMENTS EXPLAING What it does so another develoepr can follow
Stack:

- Node.js
- TypeScript
- Express (DO NOT use NestJS)
- PostgreSQL
- Redis optional (for notifications or queue)
- OAuth Bearer Token Authentication

Architecture Requirements:

- Follow Clean Architecture principles (Khalil Stemmler style)
- Controllers must remain thin
- Business logic must live in use cases
- Repository pattern for data access
- Separation of domain, application, infrastructure and API layers
- Use Test Driven Development (TDD)

---

# 3. Suggested Project Structure

src/
modules/
auth/
users/
traders/
jobs/
matching/
messaging/
reviews/
notifications/

common/
api/
domain/
infra/



Each module should contain:

- routes
- controller
- use cases
- repository interfaces
- infrastructure implementations
- tests

---

# 4. Database Schema (MVP)

## users

id
oauth_subject
role (customer | trader | admin)
email
name
created_at

## trader_profiles


id
user_id
trade_type
service_mode (radius | postcode)
radius_km
postcodes[]
available_now
evenings_only
rating_avg
review_count

## jobs


id
customer_id
trade_type
title
description
postcode
budget_cap
status (open | accepted | completed | cancelled)
accepted_trader_id
created_at


## job_interest


id
job_id
trader_id
status (interested | accepted | rejected)
created_at


## messages


id
job_id
sender_id
body
created_at

## reviews


id
job_id
trader_id
customer_id
rating
text
created_at



---

# 5. Development Phases

---

# Phase 1 – Project Setup

Objective:
Create the basic API project and development environment.

Tasks:

- create Express TypeScript API
- configure ESLint and formatting
- configure environment configuration
- configure test framework
- implement `/health` endpoint
- configure database connection
- set up migrations

Deliverables:

- running API
- health check endpoint
- working tests
- connected database

---

# Phase 2 – Authentication

Objective:
Secure API using OAuth bearer tokens.

Tasks:

- implement OAuth token validation middleware
- extract `sub` from token
- map OAuth subject to internal user record
- create user if not exists
- attach user to request context
- implement role guard middleware

Endpoints:


GET /me


Deliverables:

- authenticated API
- role-based access

---

# Phase 3 – Trader Profile Module

Objective:
Allow traders to configure service area and availability.

Endpoints:


POST /trader/profile
GET /trader/profile
PATCH /trader/profile


Fields:

- trade_type
- service_mode (radius or postcode)
- radius_km
- postcodes[]
- available_now
- evenings_only

Rules:

- trader role only
- either radius OR postcode required

Deliverables:

- trader profile stored
- validation implemented
- tests written

---

# Phase 4 – Job Creation

Objective:
Allow customers to create jobs under £50.

Endpoints:


POST /jobs
GET /jobs/:id
GET /jobs?mine=true


Fields:

- trade_type
- title
- description
- postcode
- budget_cap

Rules:

- customer role only
- budget must be <= £50
- status defaults to "open"

Deliverables:

- job creation working
- validation implemented
- tests written

---

# Phase 5 – Matching Engine

Objective:
Match jobs with eligible traders.

Matching rules:

- same trade_type
- within service radius OR postcode coverage
- optionally filter by availability

Deliverables:

- matching service
- tests covering matching logic

---

# Phase 6 – Job Acceptance

Objective:
Allow traders to claim jobs.

Endpoints:


POST /jobs/:id/interest
POST /jobs/:id/accept
GET /trader/jobs


Rules:

- trader must be eligible
- job must be open
- only one trader can accept

Deliverables:

- job locking works
- acceptance updates job status

---

# Phase 7 – Messaging

Objective:
Allow customer and trader to communicate.

Endpoints:


POST /jobs/:id/messages
GET /jobs/:id/messages


Rules:

- only job owner and interested/accepted traders
- messages ordered by created_at

Deliverables:

- job chat system
- access control enforced

---

# Phase 8 – Completion and Reviews

Objective:
Allow jobs to be completed and reviewed.

Endpoints:


POST /jobs/:id/complete
POST /jobs/:id/review
GET /traders/:id


Rules:

- only completed jobs can be reviewed
- rating must be between 1 and 5
- one review per job

Deliverables:

- review system
- trader rating summary

---

# Phase 9 – Notifications (Optional MVP)

Objective:
Notify traders when jobs are created.

Options:

Option A:
- PostgreSQL queue

Option B:
- Redis + worker

Workflow:


job_created_event
→ match traders
→ send notifications


Deliverables:

- notification worker
- logs for success/failure

---

# 6. Recommended Build Order

The developer should implement features in this order:

1. Project setup
2. Authentication
3. Database schema
4. Trader profile
5. Job creation
6. Matching engine
7. Job acceptance
8. Messaging
9. Completion and reviews
10. Notifications

---

# 7. Definition of Done

Each feature is considered complete when:

- API endpoint implemented
- validation implemented
- role guard implemented
- business logic separated from controller
- tests written
- migrations written if needed
- no TypeScript errors
- code follows clean architecture

---

# 8. End-to-End MVP Flow

The system must support the following flow:

Customer:
1. signs in
2. posts job under £50

System:
3. matches nearby traders

Trader:
4. receives job
5. accepts job

Customer + Trader:
6. message each other

Customer:
7. marks job complete
8. leaves review

If this flow works reliably, the MVP is complete.

---

# 9. Features NOT Required for MVP

Do not implement yet:

- social network connections
- advanced ranking algorithm
- AI pricing
- mobile app
- real-time maps
- bidding systems
- subscription billing
- analytics dashboards
- advanced notifications

Focus only on core marketplace functionality.

---

# End of Document