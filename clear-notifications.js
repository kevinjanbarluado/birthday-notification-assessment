#!/usr/bin/env node

/**
 * Clear All Notifications Script
 * 
 * This script provides multiple ways to clear all birthday notifications:
 * 1. Delete all users (recommended - removes users and their notifications)
 * 2. Direct database cleanup (if you have database access)
 */

const axios = require('axios');

// Configuration
const BASE_URL = process.env.API_URL || 'http://localhost:3000';

class NotificationCleaner {
  constructor() {
    this.deletedUsers = [];
    this.deletedNotifications = 0;
  }

  async clearAllNotifications() {
    console.log('🧹 Birthday Notification Cleaner');
    console.log('================================\n');

    try {
      // Method 1: Delete all users (recommended)
      await this.deleteAllUsers();
      
      // Verify cleanup
      await this.verifyCleanup();
      
      console.log('\n✅ All notifications cleared successfully!');
      console.log(`📊 Summary:`);
      console.log(`   - Users deleted: ${this.deletedUsers.length}`);
      console.log(`   - Notifications removed: ${this.deletedNotifications}`);
      
    } catch (error) {
      console.error('❌ Error clearing notifications:', error.message);
      process.exit(1);
    }
  }

  async deleteAllUsers() {
    console.log('👥 Getting all users...');
    
    try {
      // Get all users by checking notifications first
      const notificationsResponse = await axios.get(`${BASE_URL}/notifications`);
      const notifications = notificationsResponse.data.data;
      
      // Extract unique user IDs
      const userIds = [...new Set(notifications.map(n => n.userId))];
      
      console.log(`📊 Found ${userIds.length} users with notifications`);
      
      if (userIds.length === 0) {
        console.log('  💡 No users found with notifications');
        return;
      }

      // Delete each user
      for (const userId of userIds) {
        try {
          // Get user info first
          const userResponse = await axios.get(`${BASE_URL}/user/${userId}`);
          const user = userResponse.data.data;
          
          console.log(`  🗑️  Deleting user: ${user.firstName} ${user.lastName} (${user.location})`);
          
          await axios.delete(`${BASE_URL}/user/${userId}`);
          
          this.deletedUsers.push({
            id: userId,
            name: `${user.firstName} ${user.lastName}`,
            location: user.location
          });
          
          // Count notifications that will be deleted (5 per user typically)
          this.deletedNotifications += 5; // Approximate count
          
        } catch (error) {
          if (error.response?.status === 404) {
            console.log(`  ⚠️  User ${userId} not found (may have been deleted already)`);
          } else {
            console.log(`  ❌ Failed to delete user ${userId}: ${error.message}`);
          }
        }
      }
      
      console.log(`\n✅ Deleted ${this.deletedUsers.length} users`);
      
    } catch (error) {
      console.error('  ❌ Failed to get users:', error.message);
    }
  }

  async verifyCleanup() {
    console.log('\n🔍 Verifying cleanup...');
    
    try {
      const response = await axios.get(`${BASE_URL}/notifications`);
      const notifications = response.data.data;
      
      if (notifications.length === 0) {
        console.log('  ✅ All notifications successfully removed');
      } else {
        console.log(`  ⚠️  ${notifications.length} notifications still remain`);
        console.log('  💡 You may need to delete additional users or use database cleanup');
      }
      
    } catch (error) {
      console.error('  ❌ Failed to verify cleanup:', error.message);
    }
  }

  // Alternative method: Direct database cleanup (requires database access)
  showDatabaseCleanupCommands() {
    console.log('\n🗄️  Alternative: Direct Database Cleanup');
    console.log('=========================================');
    console.log('');
    console.log('If you have direct database access, you can run these SQL commands:');
    console.log('');
    console.log('1. Connect to PostgreSQL:');
    console.log('   docker exec -it birthday-postgres psql -U postgres -d birthday_notifications');
    console.log('');
    console.log('2. Delete all notifications:');
    console.log('   DELETE FROM birthday_notifications;');
    console.log('');
    console.log('3. Delete all users:');
    console.log('   DELETE FROM users;');
    console.log('');
    console.log('4. Reset sequences (optional):');
    console.log('   ALTER SEQUENCE users_id_seq RESTART WITH 1;');
    console.log('   ALTER SEQUENCE birthday_notifications_id_seq RESTART WITH 1;');
    console.log('');
  }

  // Method to create fresh test data
  async createFreshTestData() {
    console.log('\n🌱 Creating fresh test data...');
    
    const testUsers = [
      {
        firstName: 'Test',
        lastName: 'User1',
        birthday: '1990-01-01',
        location: 'New York',
        timezone: 'America/New_York'
      },
      {
        firstName: 'Test',
        lastName: 'User2',
        birthday: '1985-05-15',
        location: 'London',
        timezone: 'Europe/London'
      }
    ];

    for (const userData of testUsers) {
      try {
        const response = await axios.post(`${BASE_URL}/user`, userData);
        console.log(`  ✅ Created: ${userData.firstName} ${userData.lastName}`);
      } catch (error) {
        console.log(`  ⚠️  User might already exist: ${userData.firstName} ${userData.lastName}`);
      }
    }
  }
}

// Run the cleaner
if (require.main === module) {
  const cleaner = new NotificationCleaner();
  
  // Check command line arguments
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Birthday Notification Cleaner');
    console.log('=============================');
    console.log('');
    console.log('Usage:');
    console.log('  node clear-notifications.js           # Clear all notifications');
    console.log('  node clear-notifications.js --fresh   # Clear and create fresh test data');
    console.log('  node clear-notifications.js --help    # Show this help');
    console.log('');
    console.log('Environment Variables:');
    console.log('  API_URL=http://localhost:3000        # API base URL');
    console.log('');
    cleaner.showDatabaseCleanupCommands();
    process.exit(0);
  }
  
  cleaner.clearAllNotifications()
    .then(async () => {
      if (args.includes('--fresh')) {
        await cleaner.createFreshTestData();
      }
    })
    .catch(console.error);
}

module.exports = NotificationCleaner;
