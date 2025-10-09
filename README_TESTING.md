# Birthday Notification Status Testing Guide

This guide provides step-by-step instructions for testing all birthday notification statuses (`pending`, `sent`, `failed`, `retrying`) in the Birthday Notification System.

## 📋 Table of Contents

- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Step-by-Step Testing](#step-by-step-testing)
- [API Endpoints Reference](#api-endpoints-reference)
- [Automated Testing](#automated-testing)
- [Troubleshooting](#troubleshooting)
- [Cleanup](#cleanup)

## Prerequisites

### Required Software
- Docker and Docker Compose
- curl (for API testing)
- Node.js (for running test scripts)

### Environment Setup
1. Clone the repository
2. Navigate to the project directory
3. Ensure Docker is running

## Quick Start

### 1. Start the Application
```bash
# Start all services (database, API, webhook server)
docker-compose up -d

# Verify services are running
docker ps
```

### 2. Verify Services
```bash
# Check API health
curl http://localhost:3000/health

# Check webhook server
curl http://localhost:8080/health
```

Expected responses:
- API: `{"success":true,"message":"Service is healthy",...}`
- Webhook: `{"status":"ok","message":"Webhook server is running"}`

## Step-by-Step Testing

### Step 1: Create Test Users

Create users to generate birthday notifications:

```bash
# User 1: Alice Johnson (Los Angeles)
curl -X POST http://localhost:3000/user \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Alice",
    "lastName": "Johnson",
    "birthday": "1990-06-15",
    "location": "Los Angeles",
    "timezone": "America/Los_Angeles"
  }'

# User 2: Bob Smith (London)
curl -X POST http://localhost:3000/user \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Bob",
    "lastName": "Smith",
    "birthday": "1985-03-20",
    "location": "London",
    "timezone": "Europe/London"
  }'

# User 3: Charlie Brown (Tokyo)
curl -X POST http://localhost:3000/user \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Charlie",
    "lastName": "Brown",
    "birthday": "1992-10-16",
    "location": "Tokyo",
    "timezone": "Asia/Tokyo"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": "user-uuid",
    "firstName": "Alice",
    "lastName": "Johnson",
    "birthday": "1990-06-15",
    "location": "Los Angeles",
    "timezone": "America/Los_Angeles",
    "createdAt": "2025-01-01T00:00:00.000Z"
  }
}
```

### Step 2: View All Notifications

Check all created notifications:

```bash
curl http://localhost:3000/notifications
```

**Expected Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "notification-uuid",
      "userId": "user-uuid",
      "scheduledDate": "2025-06-14T16:00:00.000Z",
      "sentAt": null,
      "status": "pending",
      "retryCount": 0,
      "errorMessage": null,
      "user": {
        "id": "user-uuid",
        "firstName": "Alice",
        "lastName": "Johnson",
        "timezone": "America/Los_Angeles"
      }
    }
  ],
  "count": 12
}
```

### Step 3: Test PENDING Status

View pending notifications:

```bash
curl http://localhost:3000/notifications/status/pending
```

**What to expect:**
- All newly created notifications start with `"status": "pending"`
- `sentAt` is `null`
- `retryCount` is `0`
- `errorMessage` is `null`

### Step 4: Test SENT Status

Manually mark a notification as sent:

```bash
# First, get a notification ID from Step 2
NOTIFICATION_ID="your-notification-id-here"

# Mark as sent
curl -X PUT http://localhost:3000/notifications/$NOTIFICATION_ID/status \
  -H "Content-Type: application/json" \
  -d '{"status": "sent"}'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Notification status updated successfully",
  "data": {
    "id": "notification-uuid",
    "status": "sent",
    "sentAt": "2025-01-01T12:00:00.000Z",
    "errorMessage": null
  }
}
```

**Verify sent notifications:**
```bash
curl http://localhost:3000/notifications/status/sent
```

### Step 5: Test FAILED Status

Mark a notification as failed:

```bash
# Get another notification ID
NOTIFICATION_ID="another-notification-id"

# Mark as failed with error message
curl -X PUT http://localhost:3000/notifications/$NOTIFICATION_ID/status \
  -H "Content-Type: application/json" \
  -d '{
    "status": "failed",
    "errorMessage": "Webhook endpoint unreachable"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Notification status updated successfully",
  "data": {
    "id": "notification-uuid",
    "status": "failed",
    "sentAt": null,
    "errorMessage": "Webhook endpoint unreachable"
  }
}
```

**Verify failed notifications:**
```bash
curl http://localhost:3000/notifications/status/failed
```

### Step 6: Test RETRYING Status

Mark a notification as retrying:

```bash
# Get another notification ID
NOTIFICATION_ID="third-notification-id"

# Mark as retrying
curl -X PUT http://localhost:3000/notifications/$NOTIFICATION_ID/status \
  -H "Content-Type: application/json" \
  -d '{"status": "retrying"}'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Notification status updated successfully",
  "data": {
    "id": "notification-uuid",
    "status": "retrying",
    "sentAt": null
  }
}
```

**Verify retrying notifications:**
```bash
curl http://localhost:3000/notifications/status/retrying
```

### Step 7: Test Status Transitions

Test changing between different statuses:

```bash
# Transition: pending -> retrying
curl -X PUT http://localhost:3000/notifications/$NOTIFICATION_ID/status \
  -H "Content-Type: application/json" \
  -d '{"status": "retrying"}'

# Transition: retrying -> failed
curl -X PUT http://localhost:3000/notifications/$NOTIFICATION_ID/status \
  -H "Content-Type: application/json" \
  -d '{"status": "failed", "errorMessage": "Retry failed"}'

# Transition: failed -> sent (recovery)
curl -X PUT http://localhost:3000/notifications/$NOTIFICATION_ID/status \
  -H "Content-Type: application/json" \
  -d '{"status": "sent"}'
```

## API Endpoints Reference

### User Management
```bash
# Create user
POST /user
Content-Type: application/json
{
  "firstName": "string",
  "lastName": "string", 
  "birthday": "YYYY-MM-DD",
  "location": "string",
  "timezone": "string"
}

# Get user
GET /user/{id}

# Update user
PUT /user/{id}

# Delete user
DELETE /user/{id}
```

### Notification Management
```bash
# Get all notifications
GET /notifications

# Get notifications by status
GET /notifications/status/{status}
# Where {status} can be: pending, sent, failed, retrying

# Update notification status
PUT /notifications/{id}/status
Content-Type: application/json
{
  "status": "pending|sent|failed|retrying",
  "errorMessage": "string (optional)"
}
```

### Health Checks
```bash
# API health
GET /health

# Webhook health
GET http://localhost:8080/health
```

## Automated Testing

### Run Complete Test Suite

```bash
# Run comprehensive automated tests
node test-notification-statuses.js
```

**What it does:**
- Creates test users
- Generates notifications
- Tests all statuses
- Demonstrates status transitions
- Provides detailed output

### Run with Help

```bash
# Show usage information
node test-notification-statuses.js --help
```

## Status Explanations

### PENDING ⏳
- **When**: Newly created notifications waiting to be sent
- **Characteristics**: 
  - `sentAt`: null
  - `retryCount`: 0
  - `errorMessage`: null
- **Next**: Changes to `retrying` when scheduler processes it

### SENT ✅
- **When**: Successfully delivered notifications
- **Characteristics**:
  - `sentAt`: timestamp when sent
  - `errorMessage`: null
- **Next**: Usually final state

### FAILED ❌
- **When**: Notifications that failed after retries
- **Characteristics**:
  - `sentAt`: null
  - `errorMessage`: failure description
  - `retryCount`: number of attempts made
- **Next**: Can be manually retried or rescheduled

### RETRYING 🔄
- **When**: Notifications currently being retried
- **Characteristics**:
  - `sentAt`: null
  - `retryCount`: incremented on each retry
- **Next**: Changes to `sent` or `failed`

## Troubleshooting

### Common Issues

**1. Route not found (404)**
```bash
# Solution: Rebuild Docker container
docker-compose build birthday-service
docker-compose up -d birthday-service
```

**2. No notifications created**
```bash
# Check if user creation succeeded
curl http://localhost:3000/user/{user-id}

# Verify database connection
docker logs birthday-service
```

**3. Webhook server not responding**
```bash
# Check webhook container
docker logs webhook-server

# Restart webhook server
docker-compose restart webhook-server
```

**4. Database connection issues**
```bash
# Check database container
docker logs birthday-postgres

# Verify database is healthy
docker exec birthday-postgres pg_isready -U postgres
```

### Debug Commands

```bash
# Check container status
docker ps

# View application logs
docker logs birthday-service

# View database logs
docker logs birthday-postgres

# View webhook logs
docker logs webhook-server

# Check database directly
docker exec -it birthday-postgres psql -U postgres -d birthday_notifications
```

## Cleanup

### Remove All Notifications

**Method 1: Delete Users (Recommended)**
```bash
# Delete individual users (notifications are automatically removed)
curl -X DELETE http://localhost:3000/user/{user-id}
```

**Method 2: Use Cleaner Script**
```bash
# Clear all notifications
node clear-notifications.js

# Clear and create fresh test data
node clear-notifications.js --fresh
```

**Method 3: Database Cleanup**
```bash
# Connect to database
docker exec -it birthday-postgres psql -U postgres -d birthday_notifications

# Delete all notifications
DELETE FROM birthday_notifications;

# Delete all users
DELETE FROM users;
```

### Stop Services

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (complete cleanup)
docker-compose down -v
```

## Environment Variables

```bash
# API Configuration
PORT=3000
NODE_ENV=production

# Database Configuration
DB_HOST=postgres
DB_PORT=5432
DB_NAME=birthday_notifications
DB_USER=postgres
DB_PASSWORD=password

# Webhook Configuration
WEBHOOK_URL=http://webhook-server:8080/webhook

# Scheduler Configuration
SCHEDULER_TIMEZONE=UTC
BIRTHDAY_NOTIFICATION_HOUR=9
BIRTHDAY_NOTIFICATION_MINUTE=0
RECOVERY_CHECK_INTERVAL_MINUTES=60
MAX_RETRY_ATTEMPTS=3
```

## Testing Checklist

- [ ] Services start successfully
- [ ] Health checks pass
- [ ] Users can be created
- [ ] Notifications are generated (5 per user for next 5 years)
- [ ] PENDING status works
- [ ] SENT status can be set manually
- [ ] FAILED status can be set with error message
- [ ] RETRYING status can be set
- [ ] Status transitions work
- [ ] Filtering by status works
- [ ] Cleanup works

## Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review Docker container logs
3. Verify all services are running
4. Check database connectivity
5. Ensure webhook server is accessible

For additional help, refer to the main project documentation or contact the development team.
