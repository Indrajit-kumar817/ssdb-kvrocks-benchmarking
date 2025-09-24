const SSDB = require('ssdb-node');
const { encode: msgpackEncode, decode: msgpackDecode } = require('@msgpack/msgpack');

async function testNativeBinary() {
  const client = new SSDB({
    host: '127.0.0.1',
    port: 8890,
    timeout: 10000,
    promisify: true
  });

  try {
    const testObj = {
      id: 'test_001',
      name: 'Test User',
      data: 'some test data with special chars: àáâãäå',
      number: 42,
      nested: { a: 1, b: 2 }
    };

    console.log('🔧 Testing native binary data handling...\n');

    // Test 1: JSON with raw Buffer
    console.log('📄 Testing JSON with raw Buffer...');
    const jsonBuffer = Buffer.from(JSON.stringify(testObj), 'utf8');
    console.log('JSON buffer length:', jsonBuffer.length);
    
    await client.set('test_json_raw', jsonBuffer);
    const jsonRetrieved = await client.get('test_json_raw');
    
    console.log('JSON retrieved type:', typeof jsonRetrieved);
    console.log('JSON retrieved is Buffer:', Buffer.isBuffer(jsonRetrieved));
    console.log('JSON retrieved length:', jsonRetrieved?.length);
    
    let jsonRestored;
    if (Buffer.isBuffer(jsonRetrieved)) {
      jsonRestored = JSON.parse(jsonRetrieved.toString('utf8'));
    } else {
      jsonRestored = JSON.parse(jsonRetrieved);
    }
    console.log('JSON parse success:', jsonRestored.id === testObj.id);
    console.log('');

    // Test 2: MessagePack with raw Buffer
    console.log('📦 Testing MessagePack with raw Buffer...');
    const msgpackBuffer = Buffer.from(msgpackEncode(testObj));
    console.log('MessagePack buffer length:', msgpackBuffer.length);
    
    await client.set('test_msgpack_raw', msgpackBuffer);
    const msgpackRetrieved = await client.get('test_msgpack_raw');
    
    console.log('MessagePack retrieved type:', typeof msgpackRetrieved);
    console.log('MessagePack retrieved is Buffer:', Buffer.isBuffer(msgpackRetrieved));
    console.log('MessagePack retrieved length:', msgpackRetrieved?.length);
    
    try {
      let msgpackData;
      if (Buffer.isBuffer(msgpackRetrieved)) {
        msgpackData = msgpackRetrieved;
      } else {
        msgpackData = Buffer.from(msgpackRetrieved, 'binary');
      }
      
      const msgpackRestored = msgpackDecode(msgpackData);
      console.log('MessagePack parse success:', msgpackRestored.id === testObj.id);
      console.log('MessagePack restored object:', msgpackRestored);
    } catch (err) {
      console.error('MessagePack parse error:', err.message);
      console.log('Original first 20 bytes:', Array.from(msgpackBuffer.slice(0, 20)));
      if (msgpackRetrieved) {
        const retrievedBuffer = Buffer.isBuffer(msgpackRetrieved) ? msgpackRetrieved : Buffer.from(msgpackRetrieved, 'binary');
        console.log('Retrieved first 20 bytes:', Array.from(retrievedBuffer.slice(0, 20)));
      }
    }

    console.log('\n✅ Native binary test completed');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testNativeBinary();