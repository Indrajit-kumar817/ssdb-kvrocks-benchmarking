const SSDB = require('ssdb-node');
const { encode: msgpackEncode, decode: msgpackDecode } = require('@msgpack/msgpack');

async function testBase64Fix() {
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
      data: 'some test data',
      number: 42
    };

    console.log('🔧 Testing Base64 encoding fix...\n');

    // Test MessagePack with Base64
    console.log('📦 Testing MessagePack with Base64...');
    const msgpackBuffer = Buffer.from(msgpackEncode(testObj));
    console.log('MessagePack serialized size:', msgpackBuffer.length);
    
    // Store as base64
    await client.set('test_msgpack_b64', msgpackBuffer.toString('base64'));
    const msgpackRetrieved = await client.get('test_msgpack_b64');
    
    console.log('MessagePack retrieved type:', typeof msgpackRetrieved);
    console.log('MessagePack retrieved is base64 string:', typeof msgpackRetrieved === 'string');
    
    // Convert back from base64
    const msgpackRestored = Buffer.from(msgpackRetrieved, 'base64');
    console.log('MessagePack restored buffer length:', msgpackRestored.length);
    console.log('Original vs restored length match:', msgpackBuffer.length === msgpackRestored.length);
    
    try {
      const msgpackParsed = msgpackDecode(msgpackRestored);
      console.log('MessagePack parsed successfully:', msgpackParsed.id === testObj.id);
      console.log('Parsed object:', msgpackParsed);
    } catch (err) {
      console.error('MessagePack decode error:', err.message);
    }

    console.log('\n✅ Base64 fix test completed successfully');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testBase64Fix();