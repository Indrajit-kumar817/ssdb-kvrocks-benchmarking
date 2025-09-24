const fs = require('fs').promises;
const { encode: msgpackEncode, decode: msgpackDecode } = require('@msgpack/msgpack');
const protobuf = require('protobufjs');

class SerializationBenchmarkDemo {
  constructor() {
    this.TestObject = null;
    this.sampleSize = 1000;
    this.testData = [];
    this.results = {
      json: { sizes: [], writeTimes: [], readTimes: [] },
      messagepack: { sizes: [], writeTimes: [], readTimes: [] },
      protobuf: { sizes: [], writeTimes: [], readTimes: [] }
    };
  }

  async initialize() {
    // Load Protobuf schema
    const root = await protobuf.load('test-object.proto');
    this.TestObject = root.lookupType('benchmark.TestObject');
    
    console.log('✓ Protobuf schema loaded');
  }

  generateSyntheticData() {
    console.log(`Generating ${this.sampleSize} synthetic objects...`);
    
    const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones'];
    const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix'];
    const states = ['NY', 'CA', 'IL', 'TX', 'AZ'];
    const tags = ['premium', 'verified', 'new', 'active', 'vip'];

    for (let i = 0; i < this.sampleSize; i++) {
      // Generate ~100 byte payload
      const largePayload = 'x'.repeat(50 + Math.floor(Math.random() * 50));
      
      const obj = {
        id: `user_${i.toString().padStart(6, '0')}`,
        name: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
        email: `user${i}@example.com`,
        age: 25 + (i * 5),
        is_active: i % 2 === 0,
        score: 75.5 + (i * 2.3),
        tags: tags.slice(0, (i % 3) + 1),
        address: {
          street: `${100 + (i * 50)} Main St`,
          city: cities[i % cities.length],
          state: states[i % states.length],
          zip_code: (10000 + i).toString(),
          country: 'USA',
          coordinates: {
            lat: 40.7128 + (i * 0.1),
            lng: -74.0060 + (i * 0.1)
          }
        },
        metadata: {
          source: ['web', 'mobile', 'api'][i % 3],
          campaign: `campaign_${i}`,
          referrer: ['google', 'facebook', 'direct'][i % 3],
          device_type: ['desktop', 'mobile', 'tablet'][i % 3]
        },
        large_payload: largePayload,
        created_at: Date.now() - (i * 86400000),
        updated_at: Date.now() - (i * 3600000)
      };
      
      this.testData.push(obj);
    }
    
    console.log(`✓ Generated ${this.testData.length} test objects`);
  }

  // JSON Serialization
  serializeJSON(obj) {
    return Buffer.from(JSON.stringify(obj), 'utf8');
  }

  deserializeJSON(buffer) {
    return JSON.parse(buffer.toString('utf8'));
  }

  // MessagePack Serialization
  serializeMessagePack(obj) {
    return Buffer.from(msgpackEncode(obj));
  }

  deserializeMessagePack(buffer) {
    return msgpackDecode(buffer);
  }

  // Protobuf Serialization
  serializeProtobuf(obj) {
    const message = this.TestObject.create(obj);
    return this.TestObject.encode(message).finish();
  }

  deserializeProtobuf(buffer) {
    return this.TestObject.decode(buffer);
  }

  // Mock storage operations with simulated latency
  async mockSetOperation(key, data) {
    const latency = 0.1 + Math.random() * 0.5; // 0.1-0.6ms
    await new Promise(resolve => setTimeout(resolve, latency));
    return true;
  }

  async mockGetOperation(key) {
    const latency = 0.1 + Math.random() * 0.3; // 0.1-0.4ms
    await new Promise(resolve => setTimeout(resolve, latency));
    return true;
  }

  async benchmarkFormat(formatName, serializeFn, deserializeFn) {
    console.log(`\n📊 Benchmarking ${formatName}...`);
    
    const sizes = [];
    const writeTimes = [];
    const readTimes = [];

    for (let i = 0; i < this.testData.length; i++) {
      const obj = this.testData[i];
      const key = `${formatName}_${obj.id}`;

      try {
        // Serialize
        const serialized = serializeFn.call(this, obj);
        sizes.push(serialized.length);

        // Write benchmark (mock storage)
        const writeStart = process.hrtime.bigint();
        await this.mockSetOperation(key, serialized);
        const writeEnd = process.hrtime.bigint();
        const writeTimeMs = Number(writeEnd - writeStart) / 1000000;
        writeTimes.push(writeTimeMs);

        // Read benchmark (mock retrieval + deserialization)
        const readStart = process.hrtime.bigint();
        await this.mockGetOperation(key);
        const deserialized = deserializeFn.call(this, serialized);
        const readEnd = process.hrtime.bigint();
        const readTimeMs = Number(readEnd - readStart) / 1000000;
        readTimes.push(readTimeMs);

        // Verify deserialization worked
        if (!deserialized || deserialized.id !== obj.id) {
          throw new Error(`Deserialization failed for ${formatName} at index ${i}`);
        }

        console.log(`  Object ${i + 1}: Size=${serialized.length}b, Write=${writeTimeMs.toFixed(3)}ms, Read=${readTimeMs.toFixed(3)}ms`);

      } catch (error) {
        console.error(`Error in ${formatName} benchmark at index ${i}:`, error.message);
        throw error;
      }
    }

    // Store results
    this.results[formatName.toLowerCase()] = {
      sizes,
      writeTimes,
      readTimes
    };

    console.log(`✓ ${formatName} benchmark completed`);
  }

  calculateStats(values) {
    if (values.length === 0) return { count: 0, avg: 0, min: 0, max: 0, p50: 0, p95: 0 };
    
    const sorted = [...values].sort((a, b) => a - b);
    const sum = values.reduce((a, b) => a + b, 0);
    
    return {
      count: values.length,
      avg: sum / values.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      p50: sorted[Math.floor(sorted.length * 0.5)],
      p95: sorted[Math.floor(sorted.length * 0.95)]
    };
  }

  displayResults() {
    console.log('\n' + '='.repeat(80));
    console.log('🎯 SERIALIZATION BENCHMARK RESULTS (Mock Storage)');
    console.log('='.repeat(80));

    const formats = ['json', 'messagepack', 'protobuf'];
    const summary = {};

    formats.forEach(format => {
      const data = this.results[format];
      const sizeStats = this.calculateStats(data.sizes);
      const writeStats = this.calculateStats(data.writeTimes);
      const readStats = this.calculateStats(data.readTimes);

      summary[format] = {
        serialized_size: sizeStats,
        write_latency_ms: writeStats,
        read_latency_ms: readStats
      };

      console.log(`\n📊 ${format.toUpperCase()} Results:`);
      console.log(`  Serialized Size (bytes):`);
      console.log(`    Average: ${sizeStats.avg.toFixed(2)} | Min: ${sizeStats.min} | Max: ${sizeStats.max}`);
      console.log(`    P50: ${sizeStats.p50} | P95: ${sizeStats.p95}`);
      
      console.log(`  Write Latency (ms):`);
      console.log(`    Average: ${writeStats.avg.toFixed(3)} | Min: ${writeStats.min.toFixed(3)} | Max: ${writeStats.max.toFixed(3)}`);
      console.log(`    P50: ${writeStats.p50.toFixed(3)} | P95: ${writeStats.p95.toFixed(3)}`);
      
      console.log(`  Read Latency (ms):`);
      console.log(`    Average: ${readStats.avg.toFixed(3)} | Min: ${readStats.min.toFixed(3)} | Max: ${readStats.max.toFixed(3)}`);
      console.log(`    P50: ${readStats.p50.toFixed(3)} | P95: ${readStats.p95.toFixed(3)}`);
    });

    // Comparison table
    console.log('\n📈 COMPARISON SUMMARY:');
    console.log('-'.repeat(80));
    console.log('Format'.padEnd(12) + 'Avg Size (bytes)'.padEnd(18) + 'Avg Write (ms)'.padEnd(16) + 'Avg Read (ms)');
    console.log('-'.repeat(80));
    
    formats.forEach(format => {
      const data = summary[format];
      console.log(
        format.toUpperCase().padEnd(12) +
        data.serialized_size.avg.toFixed(0).padEnd(18) +
        data.write_latency_ms.avg.toFixed(3).padEnd(16) +
        data.read_latency_ms.avg.toFixed(3)
      );
    });

    console.log('\n💡 Key Insights:');
    const jsonSize = summary.json.serialized_size.avg;
    const msgpackSize = summary.messagepack.serialized_size.avg;
    const protobufSize = summary.protobuf.serialized_size.avg;
    
    console.log(`• MessagePack is ${((jsonSize / msgpackSize - 1) * 100).toFixed(1)}% more compact than JSON`);
    console.log(`• Protobuf is ${((jsonSize / protobufSize - 1) * 100).toFixed(1)}% more compact than JSON`);
    console.log(`• Protobuf is ${((msgpackSize / protobufSize - 1) * 100).toFixed(1)}% more compact than MessagePack`);

    return summary;
  }

  async saveResults(summary) {
    const resultsData = {
      timestamp: new Date().toISOString(),
      sample_size: this.sampleSize,
      note: "Demo results with mock storage operations - actual SSDB latencies may vary",
      summary: summary,
      raw_data: this.results
    };

    const filename = `demo_results_${Date.now()}.json`;
    await fs.writeFile(filename, JSON.stringify(resultsData, null, 2));
    console.log(`\n💾 Results saved to: ${filename}`);
  }

  async run() {
    try {
      console.log('🚀 Starting Serialization Benchmark Demo');
      console.log(`Sample size: ${this.sampleSize} objects`);
      console.log('Formats: JSON, MessagePack, Protobuf');
      console.log('Note: Using mock storage operations (SSDB connection not available)\n');

      await this.initialize();
      this.generateSyntheticData();

      // Run benchmarks
      await this.benchmarkFormat('JSON', this.serializeJSON, this.deserializeJSON);
      await this.benchmarkFormat('MessagePack', this.serializeMessagePack, this.deserializeMessagePack);
      await this.benchmarkFormat('Protobuf', this.serializeProtobuf, this.deserializeProtobuf);

      // Display and save results
      const summary = this.displayResults();
      await this.saveResults(summary);
      
      console.log('\n✅ Benchmark demo completed successfully!');
      console.log('\n🔧 To run with real SSDB:');
      console.log('1. Ensure SSDB server is running on port 8890');
      console.log('2. Test connection: telnet localhost 8890');
      console.log('3. Run: node benchmark.js');
      
    } catch (error) {
      console.error('\n❌ Benchmark failed:', error);
      throw error;
    }
  }
}

// Run the demo
if (require.main === module) {
  const benchmark = new SerializationBenchmarkDemo();
  benchmark.run().catch(console.error);
}

module.exports = SerializationBenchmarkDemo;