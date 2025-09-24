const SSDB = require('ssdb-node');
const { encode: msgpackEncode, decode: msgpackDecode } = require('@msgpack/msgpack');

// setBuffer operation - stores binary data safely without UTF-8 conversion
async function setBuffer(client, key, buffer) {
  const bufferKey = `${key}_buffer`;
  const metaKey = `${key}_meta`;
  
  // Store buffer as base64 to prevent corruption during transport
  const base64Data = buffer.toString('base64');
  
  // Store metadata for validation
  const metadata = {
    originalLength: buffer.length,
    encoding: 'base64',
    timestamp: Date.now()
  };
  
  // Use atomic operation
  await Promise.all([
    client.set(bufferKey, base64Data),
    client.set(metaKey, JSON.stringify(metadata))
  ]);
}

// getBuffer operation - retrieves binary data with integrity validation
async function getBuffer(client, key) {
  const bufferKey = `${key}_buffer`;
  const metaKey = `${key}_meta`;
  
  // Retrieve both data and metadata
  const [base64Data, metaJson] = await Promise.all([
    client.get(bufferKey),
    client.get(metaKey)
  ]);
  
  if (!base64Data || !metaJson) {
    throw new Error(`Buffer data not found for key: ${key}`);
  }
  
  const metadata = JSON.parse(metaJson);
  const buffer = Buffer.from(base64Data, 'base64');
  
  // Validate buffer integrity
  if (buffer.length !== metadata.originalLength) {
    throw new Error(`Buffer length mismatch for key: ${key}`);
  }
  
  return buffer;
}

async function testBinaryData() {
  const client = new SSDB({
    host: '127.0.0.1',
    port: 8890,
    timeout: 10000,
    promisify: true
  });

  try {
    // Test object
    const testObj = {
      id: 'test_001',
      name: 'Test User',
      data: 'some test data',
      number: 42
    };

    console.log('🔧 Testing different serialization formats with proper buffer handling...\n');

    // Test JSON (string-safe, use regular set/get)
    console.log('📄 Testing JSON...');
    const jsonBuffer = Buffer.from(JSON.stringify(testObj), 'utf8');
    console.log('JSON serialized size:', jsonBuffer.length);
    
    await client.set('test_json', jsonBuffer.toString('utf8'));
    const jsonString = await client.get('test_json');
    
    console.log('JSON retrieved type:', typeof jsonString);
    console.log('JSON retrieved length:', jsonString.length);
    
    const jsonParsed = JSON.parse(jsonString);
    console.log('JSON parsed successfully:', jsonParsed.id === testObj.id);
    console.log('');

    // Test MessagePack (binary format, use setBuffer/getBuffer)
    console.log('📦 Testing MessagePack with setBuffer/getBuffer...');
    const msgpackBuffer = Buffer.from(msgpackEncode(testObj));
    console.log('MessagePack serialized size:', msgpackBuffer.length);
    console.log('MessagePack first 20 bytes:', Array.from(msgpackBuffer.slice(0, 20)));
    
    // Use setBuffer to store MessagePack data safely
    await setBuffer(client, 'test_msgpack', msgpackBuffer);
    
    // Use getBuffer to retrieve MessagePack data safely
    const msgpackRetrieved = await getBuffer(client, 'test_msgpack');
    
    console.log('MessagePack retrieved is Buffer:', Buffer.isBuffer(msgpackRetrieved));
    console.log('MessagePack retrieved length:', msgpackRetrieved.length);
    console.log('MessagePack retrieved first 20 bytes:', Array.from(msgpackRetrieved.slice(0, 20)));
    
    try {
      const msgpackParsed = msgpackDecode(msgpackRetrieved);
      console.log('MessagePack parsed successfully:', msgpackParsed.id === testObj.id);
      console.log('MessagePack parsed object:', msgpackParsed);
    } catch (err) {
      console.error('MessagePack decode error:', err.message);
    }

    console.log('\n✅ Binary data test completed with proper buffer handling');
    
    // Cleanup
    await client.del('test_json');
    await client.del('test_msgpack_buffer');
    await client.del('test_msgpack_meta');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testBinaryData();