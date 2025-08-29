const { initializeApp } = require('firebase/app');
const { getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc } = require('firebase/firestore');
const { getAuth } = require('firebase/auth');
require('dotenv').config();

// Configuração do Firebase usando variáveis de ambiente
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

console.log('🔧 Configuração do Firebase:');
console.log('Project ID:', firebaseConfig.projectId);
console.log('Auth Domain:', firebaseConfig.authDomain);
console.log('API Key:', firebaseConfig.apiKey ? '✅ Definida' : '❌ Não definida');
console.log('App ID:', firebaseConfig.appId ? '✅ Definida' : '❌ Não definida');
console.log('');

async function testFirebaseConnection() {
  try {
    console.log('🚀 Inicializando Firebase...');
    
    // Inicializar Firebase
    const app = initializeApp(firebaseConfig);
    console.log('✅ Firebase inicializado com sucesso');
    
    // Inicializar Firestore
    const db = getFirestore(app);
    console.log('✅ Firestore inicializado');
    
    // Inicializar Auth
    const auth = getAuth(app);
    console.log('✅ Firebase Auth inicializado');
    
    // Teste de escrita no Firestore
    console.log('\n📝 Testando escrita no Firestore...');
    const testDocRef = doc(db, 'test', 'connection-test');
    await setDoc(testDocRef, {
      timestamp: new Date(),
      message: 'Teste de conexão realizado com sucesso',
      status: 'connected'
    });
    console.log('✅ Documento escrito com sucesso');
    
    // Teste de leitura do Firestore
    console.log('📖 Testando leitura do Firestore...');
    const docSnap = await getDoc(testDocRef);
    if (docSnap.exists()) {
      console.log('✅ Documento lido com sucesso:', docSnap.data());
    } else {
      console.log('❌ Documento não encontrado');
    }
    
    console.log('\n🎉 Todos os testes passaram! A conexão com o Firebase está funcionando.');
    
  } catch (error) {
    console.error('❌ Erro na conexão com Firebase:', error.code || error.message);
    
    if (error.code === 'permission-denied') {
      console.log('\n💡 Dica: Verifique as regras de segurança do Firestore.');
    } else if (error.code === 'invalid-api-key') {
      console.log('\n💡 Dica: Verifique se a API Key está correta no arquivo .env');
    } else if (error.code === 'project-not-found') {
      console.log('\n💡 Dica: Verifique se o Project ID está correto no arquivo .env');
    }
  }
}

// Executar teste
testFirebaseConnection();