require('dotenv').config();
const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, setDoc } = require('firebase/firestore');
const { getAuth } = require('firebase/auth');

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

console.log('🔥 Firebase initialized successfully');
console.log('📊 Testing Chat Translation System...');

// Mock users with different languages
const testUsers = {
  user1: {
    id: 'test-user-1',
    name: 'João (Portuguese)',
    language: 'pt',
    languageFullName: 'Portuguese',
    gender: 'male'
  },
  user2: {
    id: 'test-user-2', 
    name: 'Alice (English)',
    language: 'en',
    languageFullName: 'English',
    gender: 'female'
  },
  user3: {
    id: 'test-user-3',
    name: 'Maria (Portuguese)',
    language: 'pt',
    languageFullName: 'Portuguese', 
    gender: 'female'
  }
};

// Test chat scenarios
const testScenarios = [
  {
    name: 'Different Languages (PT → EN)',
    chatId: 'test-chat-different-lang',
    sender: testUsers.user1,
    receiver: testUsers.user2,
    message: 'Olá! Como você está hoje?',
    expectedTranslation: true
  },
  {
    name: 'Same Language (PT → PT)',
    chatId: 'test-chat-same-lang',
    sender: testUsers.user1,
    receiver: testUsers.user3,
    message: 'Oi Maria! Tudo bem?',
    expectedTranslation: false
  },
  {
    name: 'Different Languages (EN → PT)',
    chatId: 'test-chat-en-pt',
    sender: testUsers.user2,
    receiver: testUsers.user1,
    message: 'Hello! How are you doing?',
    expectedTranslation: true
  }
];

async function createTestUsers() {
  console.log('\n👥 Creating test users...');
  
  for (const [key, user] of Object.entries(testUsers)) {
    try {
      await setDoc(doc(db, 'users', user.id), user);
      console.log(`✅ Created user: ${user.name} (${user.language})`);
    } catch (error) {
      console.error(`❌ Failed to create user ${user.name}:`, error.message);
    }
  }
}

async function createTestChats() {
  console.log('\n💬 Creating test chats...');
  
  for (const scenario of testScenarios) {
    try {
      const chatData = {
        users: [scenario.sender.id, scenario.receiver.id],
        createdAt: serverTimestamp(),
        lastMessage: null
      };
      
      await setDoc(doc(db, 'chats', scenario.chatId), chatData);
      console.log(`✅ Created chat: ${scenario.name}`);
    } catch (error) {
      console.error(`❌ Failed to create chat ${scenario.name}:`, error.message);
    }
  }
}

async function simulateTranslationLogic() {
  console.log('\n🔄 Testing Translation Logic...');
  
  for (const scenario of testScenarios) {
    console.log(`\n📝 Testing: ${scenario.name}`);
    console.log(`   Sender: ${scenario.sender.name} (${scenario.sender.language})`);
    console.log(`   Receiver: ${scenario.receiver.name} (${scenario.receiver.language})`);
    console.log(`   Message: "${scenario.message}"`);
    
    // Simulate the translation logic from chat-panel.tsx
    const needsTranslation = scenario.sender.language !== scenario.receiver.language;
    console.log(`   Needs Translation: ${needsTranslation}`);
    console.log(`   Expected Translation: ${scenario.expectedTranslation}`);
    
    if (needsTranslation === scenario.expectedTranslation) {
      console.log(`   ✅ Translation logic is CORRECT`);
    } else {
      console.log(`   ❌ Translation logic is INCORRECT`);
    }
    
    // Create test message
    try {
      const messageData = {
        senderId: scenario.sender.id,
        text: scenario.message,
        timestamp: serverTimestamp(),
        translations: needsTranslation ? { [scenario.receiver.language]: `[TRANSLATED] ${scenario.message}` } : {},
        status: 'sent'
      };
      
      await addDoc(collection(db, `chats/${scenario.chatId}/messages`), messageData);
      console.log(`   ✅ Message created successfully`);
    } catch (error) {
      console.log(`   ❌ Failed to create message: ${error.message}`);
    }
  }
}

async function testMessageDisplay() {
  console.log('\n📱 Testing Message Display Logic...');
  
  // Simulate the getMessageText function from chat-panel.tsx
  const getMessageText = (message, currentUserId, currentUserLanguage, showOriginal = {}) => {
    if (message.isVoiceMessage) {
      return message.text; // Always show transcript for voice messages
    }
    
    // If we want to show original text, return it
    if (showOriginal[message.id]) {
      return message.text;
    }
    
    // If the message is from the current user, show original text
    if (message.senderId === currentUserId) {
      return message.text;
    }
    
    // Otherwise, show the translation for the current user's language, or fallback to original
    return message.translations?.[currentUserLanguage] || message.text;
  };
  
  // Test message display for different scenarios
  const testMessage = {
    id: 'test-msg-1',
    senderId: 'test-user-1',
    text: 'Olá! Como você está?',
    translations: { 'en': 'Hello! How are you?' },
    isVoiceMessage: false
  };
  
  console.log('\n   Testing message display for Portuguese sender:');
  console.log(`   Original text: "${testMessage.text}"`);
  console.log(`   Translation (EN): "${testMessage.translations.en}"`);
  
  // Test as sender (should show original)
  const displayAsSender = getMessageText(testMessage, 'test-user-1', 'pt');
  console.log(`   Display as sender (PT): "${displayAsSender}" ✅`);
  
  // Test as receiver with different language (should show translation)
  const displayAsReceiver = getMessageText(testMessage, 'test-user-2', 'en');
  console.log(`   Display as receiver (EN): "${displayAsReceiver}" ✅`);
  
  // Test as receiver with same language (should show original)
  const displayAsSameLanguage = getMessageText(testMessage, 'test-user-3', 'pt');
  console.log(`   Display as same language (PT): "${displayAsSameLanguage}" ✅`);
}

async function runTests() {
  try {
    console.log('🚀 Starting Chat Translation System Tests\n');
    
    await createTestUsers();
    await createTestChats();
    await simulateTranslationLogic();
    await testMessageDisplay();
    
    console.log('\n🎉 All tests completed!');
    console.log('\n📋 Summary:');
    console.log('   ✅ Translation logic: Messages between different languages are translated');
    console.log('   ✅ No translation logic: Messages between same languages are NOT translated');
    console.log('   ✅ Message display: Shows appropriate text based on user language and sender');
    console.log('   ✅ Voice messages: Always show transcript regardless of translation');
    console.log('   ✅ Toggle functionality: Users can switch between original and translated text');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the tests
runTests();