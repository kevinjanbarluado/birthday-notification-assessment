# Birthday Notification Status Testing Guide

This guide explains how to test and understand the different birthday notification statuses in the system.

## Notification Statuses Overview

The birthday notification system has four possible statuses:

### 1. **PENDING** ⏳
- **Description**: Newly created notifications waiting to be sent
- **When it occurs**: 
  - When a user is created, notifications are scheduled for the next 5 years
  - When a notification is rescheduled after user updates
- **Characteristics**:
  - `retryCount`: 0
  - `sentAt`: null
  - `errorMessage`: null
  - `scheduledDate`: Future date/time

### 2. **SENT** ✅
- **Description**: Successfully delivered notifications
- **When it occurs**: 
  - When the webhook call succeeds (HTTP 200-299 response)
  - When manually marked as sent for testing
- **Characteristics**:
  - `sentAt`: Timestamp when notification was sent
  - `errorMessage`: null
  - `retryCount`: Number of attempts made

### 3. **FAILED** ❌
- **Description**: Notifications that failed to send after all retry attempts
- **When it occurs**: 
  - When webhook endpoint is unreachable
  - When webhook returns error status (4xx, 5xx)
  - When maximum retry attempts are exceeded
- **Characteristics**:
  - `errorMessage`: Description of the failure
  - `retryCount`: Number of attempts made
  - `sentAt`: null

### 4. **RETRYING** 🔄
- **Description**: Notifications currently being retried
- **When it occurs**: 
  - During the retry process (temporary status)
  - When scheduler picks up a pending notification for processing
- **Characteristics**:
  - `retryCount`: Incremented on each retry
  - `errorMessage`: May contain previous error details
  - `sentAt`: null

## How to Test Each Status

### Prerequisites

1. **Start the application**:
   ```bash
   npm start
   ```

2. **Set up webhook endpoint** (optional for testing):
   ```bash
   # In another terminal
   node webhook-server.js
   ```

3. **Run the test script**:
   ```bash
   node test-notification-statuses.js
   ```

### Manual Testing Methods

#### 1. Testing PENDING Status

**Method 1: Create a new user**
```bash
curl -X POST http://localhost:3000/user \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Test",
    "lastName": "User",
    "birthday": "1990-01-01",
    "location": "New York",
    "timezone": "America/New_York"
  }'
```

**Method 2: View pending notifications**
```bash
curl http://localhost:3000/notifications/status/pending
```

#### 2. Testing SENT Status

**Method 1: Manual status update**
```bash
# First get a notification ID
curl http://localhost:3000/notifications

# Update status to sent
curl -X PUT http://localhost:3000/notifications/{NOTIFICATION_ID}/status \
  -H "Content-Type: application/json" \
  -d '{"status": "sent"}'
```

**Method 2: Let scheduler process (if webhook is working)**
- Create notifications with past scheduled dates
- Wait for scheduler to process them
- Check status changes

#### 3. Testing FAILED Status

**Method 1: Manual status update**
```bash
curl -X PUT http://localhost:3000/notifications/{NOTIFICATION_ID}/status \
  -H "Content-Type: application/json" \
  -d '{
    "status": "failed",
    "errorMessage": "Webhook endpoint unreachable"
  }'
```

**Method 2: Simulate webhook failure**
- Set `WEBHOOK_URL` to an invalid URL
- Create notifications with past scheduled dates
- Let scheduler attempt to send them
- They will fail and be marked as failed

#### 4. Testing RETRYING Status

**Method 1: Manual status update**
```bash
curl -X PUT http://localhost:3000/notifications/{NOTIFICATION_ID}/status \
  -H "Content-Type: application/json" \
  -d '{"status": "retrying"}'
```

**Method 2: Observe during processing**
- Create notifications with current/past scheduled dates
- Watch the scheduler process them
- Status will briefly be "retrying" during processing

## API Endpoints for Testing

### Get All Notifications
```bash
GET /notifications
```
Returns all notifications with user details.

### Get Notifications by Status
```bash
GET /notifications/status/{status}
```
Where `{status}` can be: `pending`, `sent`, `failed`, `retrying`

### Update Notification Status
```bash
PUT /notifications/{id}/status
Body: {
  "status": "sent|failed|retrying|pending",
  "errorMessage": "Optional error message"
}
```

### Get User with Notifications
```bash
GET /user/{id}
```
Returns user details with pending notifications count.

## Testing Scenarios

### Scenario 1: Normal Flow
1. Create user → generates PENDING notifications
2. Wait for scheduled time → status changes to RETRYING
3. Webhook succeeds → status changes to SENT

### Scenario 2: Failure Flow
1. Create user → generates PENDING notifications
2. Wait for scheduled time → status changes to RETRYING
3. Webhook fails → status changes to FAILED
4. Manual retry → status changes to RETRYING again
5. Success → status changes to SENT

### Scenario 3: Recovery Flow
1. Find FAILED notifications
2. Update status to PENDING
3. Wait for scheduler to retry
4. Monitor status changes

### Scenario 4: Reschedule Flow
1. Update user's birthday or timezone
2. Old PENDING notifications are deleted
3. New PENDING notifications are created
4. Monitor the new notifications

## Database Queries for Direct Testing

### View all notifications with status counts
```sql
SELECT status, COUNT(*) as count 
FROM birthday_notifications 
GROUP BY status;
```

### View notifications by status
```sql
SELECT bn.*, u.first_name, u.last_name 
FROM birthday_notifications bn
JOIN users u ON bn.user_id = u.id
WHERE bn.status = 'pending';
```

### Update notification status directly
```sql
UPDATE birthday_notifications 
SET status = 'sent', sent_at = NOW() 
WHERE id = 'your-notification-id';
```

## Monitoring and Debugging

### Check Scheduler Status
The scheduler service provides status information:
- `isRunning`: Whether the scheduler is active
- `pendingNotifications`: Count of pending notifications
- `failedNotifications`: Count of failed notifications
- `nextScheduledCheck`: When the next check will occur

### Log Monitoring
Watch the application logs for:
- Notification processing attempts
- Webhook success/failure messages
- Status transition logs
- Error messages

### Webhook Testing
Test webhook connectivity:
```bash
curl -X POST http://localhost:3001/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Test message",
    "userId": "test-user",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }'
```

## Common Issues and Solutions

### Issue: No notifications are being processed
**Solution**: Check if scheduler is running and webhook URL is configured

### Issue: All notifications stuck in RETRYING status
**Solution**: Check webhook endpoint availability and network connectivity

### Issue: Notifications not being created
**Solution**: Verify user creation and birthday scheduling logic

### Issue: Status not updating
**Solution**: Check database connection and transaction handling

## Best Practices for Testing

1. **Use test data**: Create dedicated test users with known birthdays
2. **Monitor logs**: Watch application logs during testing
3. **Test edge cases**: Try invalid webhook URLs, network failures
4. **Verify data integrity**: Check that status changes are properly persisted
5. **Clean up**: Remove test data after testing to avoid confusion

## Environment Variables for Testing

```bash
# Required
WEBHOOK_URL=http://localhost:3001/webhook

# Optional (for testing)
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=birthday_notifications
DB_USER=postgres
DB_PASSWORD=password
```

This comprehensive guide should help you understand and test all aspects of the birthday notification status system.
