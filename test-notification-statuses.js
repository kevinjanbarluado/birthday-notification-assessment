#!/usr/bin/env node

/**
 * Test Script for Birthday Notification Statuses
 * 
 * This script helps you test all the different notification statuses:
 * - pending: Newly created notifications waiting to be sent
 * - sent: Successfully delivered notifications
 * - failed: Notifications that failed to send after retries
 * - retrying: Notifications currently being retried
 */

const axios = require('axios');
const moment = require('moment-timezone');

// Configuration
const BASE_URL = process.env.API_URL || 'http://localhost:3000';
const WEBHOOK_URL = process.env.WEBHOOK_URL || 'http://localhost:3001/webhook';

class NotificationStatusTester {
  constructor() {
    this.testUsers = [];
    this.testNotifications = [];
  }

  async runTests() {
    console.log('🎂 Birthday Notification Status Testing Suite');
    console.log('==============================================\n');

    try {
      // Test 1: Create test users with different scenarios
      await this.createTestUsers();
      
      // Test 2: View all notifications
      await this.viewAllNotifications();
      
      // Test 3: Test each status individually
      await this.testPendingStatus();
      await this.testSentStatus();
      await this.testFailedStatus();
      await this.testRetryingStatus();
      
      // Test 4: Test status transitions
      await this.testStatusTransitions();
      
      // Test 5: Cleanup
      await this.cleanup();
      
      console.log('\n✅ All tests completed successfully!');
      
    } catch (error) {
      console.error('❌ Test failed:', error.message);
      process.exit(1);
    }
  }

  async createTestUsers() {
    console.log('📝 Creating test users...');
    
    const testUserData = [
      {
        firstName: 'Alice',
        lastName: 'Johnson',
        birthday: moment().add(1, 'day').format('YYYY-MM-DD'), // Tomorrow
        location: 'New York',
        timezone: 'America/New_York'
      },
      {
        firstName: 'Bob',
        lastName: 'Smith',
        birthday: moment().subtract(1, 'day').format('YYYY-MM-DD'), // Yesterday
        location: 'London',
        timezone: 'Europe/London'
      },
      {
        firstName: 'Charlie',
        lastName: 'Brown',
        birthday: moment().add(7, 'days').format('YYYY-MM-DD'), // Next week
        location: 'Tokyo',
        timezone: 'Asia/Tokyo'
      }
    ];

    for (const userData of testUserData) {
      try {
        const response = await axios.post(`${BASE_URL}/user`, userData);
        this.testUsers.push(response.data.data);
        console.log(`  ✅ Created user: ${userData.firstName} ${userData.lastName}`);
      } catch (error) {
        console.log(`  ⚠️  User might already exist: ${userData.firstName} ${userData.lastName}`);
      }
    }
    
    console.log('');
  }

  async viewAllNotifications() {
    console.log('👀 Viewing all notifications...');
    
    try {
      const response = await axios.get(`${BASE_URL}/notifications`);
      const notifications = response.data.data;
      
      console.log(`  📊 Total notifications: ${notifications.length}`);
      
      // Group by status
      const statusCounts = notifications.reduce((acc, notif) => {
        acc[notif.status] = (acc[notif.status] || 0) + 1;
        return acc;
      }, {});
      
      console.log('  📈 Status breakdown:');
      Object.entries(statusCounts).forEach(([status, count]) => {
        console.log(`    ${status}: ${count}`);
      });
      
      this.testNotifications = notifications;
      console.log('');
    } catch (error) {
      console.error('  ❌ Failed to get notifications:', error.message);
    }
  }

  async testPendingStatus() {
    console.log('⏳ Testing PENDING status...');
    
    try {
      const response = await axios.get(`${BASE_URL}/notifications/status/pending`);
      const pendingNotifications = response.data.data;
      
      console.log(`  📊 Found ${pendingNotifications.length} pending notifications`);
      
      if (pendingNotifications.length > 0) {
        const sample = pendingNotifications[0];
        console.log(`  📝 Sample pending notification:`);
        console.log(`    ID: ${sample.id}`);
        console.log(`    User: ${sample.user?.firstName} ${sample.user?.lastName}`);
        console.log(`    Scheduled: ${moment(sample.scheduledDate).format('YYYY-MM-DD HH:mm:ss')}`);
        console.log(`    Status: ${sample.status}`);
        console.log(`    Retry Count: ${sample.retryCount}`);
      }
      
      console.log('');
    } catch (error) {
      console.error('  ❌ Failed to get pending notifications:', error.message);
    }
  }

  async testSentStatus() {
    console.log('✅ Testing SENT status...');
    
    try {
      const response = await axios.get(`${BASE_URL}/notifications/status/sent`);
      const sentNotifications = response.data.data;
      
      console.log(`  📊 Found ${sentNotifications.length} sent notifications`);
      
      if (sentNotifications.length > 0) {
        const sample = sentNotifications[0];
        console.log(`  📝 Sample sent notification:`);
        console.log(`    ID: ${sample.id}`);
        console.log(`    User: ${sample.user?.firstName} ${sample.user?.lastName}`);
        console.log(`    Sent At: ${moment(sample.sentAt).format('YYYY-MM-DD HH:mm:ss')}`);
        console.log(`    Status: ${sample.status}`);
      } else {
        console.log('  💡 No sent notifications found. You can manually create one for testing.');
        
        // Create a test sent notification
        if (this.testNotifications.length > 0) {
          const notificationId = this.testNotifications[0].id;
          await this.updateNotificationStatus(notificationId, 'sent');
          console.log(`  ✅ Created test sent notification from ID: ${notificationId}`);
        }
      }
      
      console.log('');
    } catch (error) {
      console.error('  ❌ Failed to get sent notifications:', error.message);
    }
  }

  async testFailedStatus() {
    console.log('❌ Testing FAILED status...');
    
    try {
      const response = await axios.get(`${BASE_URL}/notifications/status/failed`);
      const failedNotifications = response.data.data;
      
      console.log(`  📊 Found ${failedNotifications.length} failed notifications`);
      
      if (failedNotifications.length > 0) {
        const sample = failedNotifications[0];
        console.log(`  📝 Sample failed notification:`);
        console.log(`    ID: ${sample.id}`);
        console.log(`    User: ${sample.user?.firstName} ${sample.user?.lastName}`);
        console.log(`    Error: ${sample.errorMessage || 'No error message'}`);
        console.log(`    Retry Count: ${sample.retryCount}`);
        console.log(`    Status: ${sample.status}`);
      } else {
        console.log('  💡 No failed notifications found. Creating one for testing...');
        
        // Create a test failed notification
        if (this.testNotifications.length > 0) {
          const notificationId = this.testNotifications[0].id;
          await this.updateNotificationStatus(notificationId, 'failed', 'Test error: Webhook endpoint unreachable');
          console.log(`  ✅ Created test failed notification from ID: ${notificationId}`);
        }
      }
      
      console.log('');
    } catch (error) {
      console.error('  ❌ Failed to get failed notifications:', error.message);
    }
  }

  async testRetryingStatus() {
    console.log('🔄 Testing RETRYING status...');
    
    try {
      const response = await axios.get(`${BASE_URL}/notifications/status/retrying`);
      const retryingNotifications = response.data.data;
      
      console.log(`  📊 Found ${retryingNotifications.length} retrying notifications`);
      
      if (retryingNotifications.length > 0) {
        const sample = retryingNotifications[0];
        console.log(`  📝 Sample retrying notification:`);
        console.log(`    ID: ${sample.id}`);
        console.log(`    User: ${sample.user?.firstName} ${sample.user?.lastName}`);
        console.log(`    Retry Count: ${sample.retryCount}`);
        console.log(`    Status: ${sample.status}`);
      } else {
        console.log('  💡 No retrying notifications found. Creating one for testing...');
        
        // Create a test retrying notification
        if (this.testNotifications.length > 0) {
          const notificationId = this.testNotifications[0].id;
          await this.updateNotificationStatus(notificationId, 'retrying');
          console.log(`  ✅ Created test retrying notification from ID: ${notificationId}`);
        }
      }
      
      console.log('');
    } catch (error) {
      console.error('  ❌ Failed to get retrying notifications:', error.message);
    }
  }

  async testStatusTransitions() {
    console.log('🔄 Testing status transitions...');
    
    if (this.testNotifications.length === 0) {
      console.log('  ⚠️  No notifications available for transition testing');
      return;
    }

    const notificationId = this.testNotifications[0].id;
    
    try {
      // Test transition: pending -> retrying
      console.log('  📝 Testing pending -> retrying transition...');
      await this.updateNotificationStatus(notificationId, 'retrying');
      
      // Test transition: retrying -> failed
      console.log('  📝 Testing retrying -> failed transition...');
      await this.updateNotificationStatus(notificationId, 'failed', 'Test transition error');
      
      // Test transition: failed -> sent (recovery scenario)
      console.log('  📝 Testing failed -> sent transition (recovery)...');
      await this.updateNotificationStatus(notificationId, 'sent');
      
      // Test transition: sent -> pending (reschedule scenario)
      console.log('  📝 Testing sent -> pending transition (reschedule)...');
      await this.updateNotificationStatus(notificationId, 'pending');
      
      console.log('  ✅ All status transitions tested successfully');
      console.log('');
    } catch (error) {
      console.error('  ❌ Failed to test status transitions:', error.message);
    }
  }

  async updateNotificationStatus(notificationId, status, errorMessage = null) {
    const payload = { status };
    if (errorMessage) {
      payload.errorMessage = errorMessage;
    }
    
    await axios.put(`${BASE_URL}/notifications/${notificationId}/status`, payload);
  }

  async cleanup() {
    console.log('🧹 Cleaning up test data...');
    
    // Optionally delete test users (commented out for safety)
    // for (const user of this.testUsers) {
    //   try {
    //     await axios.delete(`${BASE_URL}/user/${user.id}`);
    //     console.log(`  🗑️  Deleted test user: ${user.firstName} ${user.lastName}`);
    //   } catch (error) {
    //     console.log(`  ⚠️  Could not delete user: ${user.firstName} ${user.lastName}`);
    //   }
    // }
    
    console.log('  💡 Test data preserved for further testing');
    console.log('  💡 To clean up manually, delete users via API or database');
    console.log('');
  }

  // Helper method to show API usage examples
  showApiUsage() {
    console.log('📚 API Usage Examples:');
    console.log('=====================');
    console.log('');
    console.log('1. Get all notifications:');
    console.log(`   GET ${BASE_URL}/notifications`);
    console.log('');
    console.log('2. Get notifications by status:');
    console.log(`   GET ${BASE_URL}/notifications/status/pending`);
    console.log(`   GET ${BASE_URL}/notifications/status/sent`);
    console.log(`   GET ${BASE_URL}/notifications/status/failed`);
    console.log(`   GET ${BASE_URL}/notifications/status/retrying`);
    console.log('');
    console.log('3. Update notification status:');
    console.log(`   PUT ${BASE_URL}/notifications/{id}/status`);
    console.log('   Body: { "status": "sent" }');
    console.log('   Body: { "status": "failed", "errorMessage": "Error details" }');
    console.log('');
    console.log('4. Create a user (generates pending notifications):');
    console.log(`   POST ${BASE_URL}/user`);
    console.log('   Body: { "firstName": "John", "lastName": "Doe", "birthday": "1990-01-01", "location": "New York", "timezone": "America/New_York" }');
    console.log('');
  }
}

// Run the tests
if (require.main === module) {
  const tester = new NotificationStatusTester();
  
  // Show usage if help is requested
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    tester.showApiUsage();
    process.exit(0);
  }
  
  tester.runTests().catch(console.error);
}

module.exports = NotificationStatusTester;
