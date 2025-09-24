const SSDB = require('ssdb-node');
const fs = require('fs').promises;
const { encode: msgpackEncode, decode: msgpackDecode } = require('@msgpack/msgpack');
const protobuf = require('protobufjs');

class SSDBBufferBenchmark {
  constructor() {
    this.ssdb = null;
    this.TestObject = null;
    this.sampleSize = 50;
    this.testData = [];
    this.results = {
      json: { sizes: [], writeTimes: [], readTimes: [] },
      messagepack: { sizes: [], writeTimes: [], readTimes: [] },
      protobuf: { sizes: [], writeTimes: [], readTimes: [] }
    };
  }

  async initialize() {
    // Connect to SSDB using ssdb-node
    this.ssdb = new SSDB({
      host: '127.0.0.1',
      port: 8890,
      timeout: 60000,
      promisify: true,
      poolSize: 10,
      retries: 3
    });

    // Test connection
    try {
      await this.ssdb.set('test_connection', 'test');
      await this.ssdb.del('test_connection');
      console.log('✓ SSDB connection verified');
    } catch (err) {
      throw new Error(`SSDB connection failed: ${err.message}`);
    }
    
    // Load Protobuf schema
    const root = await protobuf.load('test-object.proto');
    this.TestObject = root.lookupType('benchmark.TestObject');
    
    console.log('✓ SSDB connected and Protobuf schema loaded');
  }

  // Simulate setBuffer operation (stores binary data with metadata)
  async setBuffer(key, buffer) {
    const bufferKey = `${key}_buffer`;
    const metaKey = `${key}_meta`;
    
    // Store buffer as base64 to prevent corruption
    const base64Data = buffer.toString('base64');
    
    // Store metadata
    const metadata = {
      originalLength: buffer.length,
      encoding: 'base64',
      timestamp: Date.now()
    };
    
    // Use multi_set for atomic operation
    await Promise.all([
      this.ssdb.set(bufferKey, base64Data),
      this.ssdb.set(metaKey, JSON.stringify(metadata))
    ]);
  }

  // Simulate getBuffer operation (retrieves binary data with validation)
  async getBuffer(key) {
    const bufferKey = `${key}_buffer`;
    const metaKey = `${key}_meta`;
    
    // Retrieve both data and metadata
    const [base64Data, metaJson] = await Promise.all([
      this.ssdb.get(bufferKey),
      this.ssdb.get(metaKey)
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

  generateSyntheticData() {
    console.log(`\nGenerating ${this.sampleSize} synthetic objects...`);
    
    const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones'];

    for (let i = 0; i < this.sampleSize; i++) {
      const largePayload = 'x'.repeat(50 + Math.floor(Math.random() * 50));
      
      const obj = {
        id: `user_${i.toString().padStart(6, '0')}`,
        name: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
        email: `user${i}@example.com`,
        age: 25 + (i * 2),
        is_active: i % 2 === 0,
        score: 75.5 + (i * 1.5),
        tags: ['tag1', 'tag2', 'tag3'].slice(0, (i % 3) + 1),
        address: {
          street: `${100 + i} Main St`,
          city: 'Test City',
          state: 'TS',
          zip_code: (10000 + i).toString(),
          country: 'USA',
          coordinates: { lat: 40.0 + i * 0.1, lng: -74.0 + i * 0.1 }
        },
        metadata: {
          source: ['web', 'mobile', 'api'][i % 3],
          campaign: `campaign_${i}`,
          device_type: ['desktop', 'mobile'][i % 2]
        },
        large_payload: largePayload,
        created_at: Date.now() - (i * 1000),
        updated_at: Date.now()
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

  async benchmarkFormat(formatName, serializeFn, deserializeFn) {
    console.log(`\n📊 Benchmarking ${formatName} with Buffer Operations...`);
    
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

        // Write benchmark using setBuffer (includes metadata overhead)
        const writeStart = process.hrtime.bigint();
        let writeRetries = 3;
        while (writeRetries > 0) {
          try {
            await this.setBuffer(key, serialized);
            break;
          } catch (err) {
            writeRetries--;
            if (writeRetries === 0) throw err;
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        }
        const writeEnd = process.hrtime.bigint();
        const writeTimeMs = Number(writeEnd - writeStart) / 1000000;
        writeTimes.push(writeTimeMs);

        // Read benchmark using getBuffer (includes validation)
        const readStart = process.hrtime.bigint();
        let retrieved;
        let readRetries = 3;
        while (readRetries > 0) {
          try {
            retrieved = await this.getBuffer(key);
            if (retrieved) break;
          } catch (err) {
            readRetries--;
            if (readRetries === 0) throw err;
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        }
        
        // Deserialize
        const deserialized = deserializeFn.call(this, retrieved);
        const readEnd = process.hrtime.bigint();
        const readTimeMs = Number(readEnd - readStart) / 1000000;
        readTimes.push(readTimeMs);

        // Verify deserialization worked
        if (!deserialized || deserialized.id !== obj.id) {
          throw new Error(`Deserialization failed for ${formatName} at index ${i}`);
        }

      } catch (error) {
        console.error(`Error in ${formatName} benchmark at index ${i}:`, error.message);
        throw error;
      }

      // Progress indicator
      if ((i + 1) % 10 === 0) {
        console.log(`  Progress: ${i + 1}/${this.testData.length}`);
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
    console.log('🎯 BUFFER OPERATIONS BENCHMARK RESULTS');
    console.log('='.repeat(80));
    console.log('Note: Using setBuffer/getBuffer simulation with metadata validation');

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
      
      console.log(`  setBuffer Latency (ms):`);
      console.log(`    Average: ${writeStats.avg.toFixed(3)} | Min: ${writeStats.min.toFixed(3)} | Max: ${writeStats.max.toFixed(3)}`);
      console.log(`    P50: ${writeStats.p50.toFixed(3)} | P95: ${writeStats.p95.toFixed(3)}`);
      
      console.log(`  getBuffer Latency (ms):`);
      console.log(`    Average: ${readStats.avg.toFixed(3)} | Min: ${readStats.min.toFixed(3)} | Max: ${readStats.max.toFixed(3)}`);
      console.log(`    P50: ${readStats.p50.toFixed(3)} | P95: ${readStats.p95.toFixed(3)}`);
    });

    // Comparison table
    console.log('\n📈 BUFFER OPERATIONS COMPARISON:');
    console.log('-'.repeat(80));
    console.log('Format'.padEnd(12) + 'Avg Size (bytes)'.padEnd(18) + 'setBuffer (ms)'.padEnd(16) + 'getBuffer (ms)');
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

    return summary;
  }

  async saveResults(summary) {
    const resultsData = {
      timestamp: new Date().toISOString(),
      sample_size: this.sampleSize,
      operation_type: "Buffer Operations (setBuffer/getBuffer simulation)",
      note: "Uses base64 encoding with metadata for binary safety and validation",
      summary: summary,
      raw_data: this.results
    };

    const filename = `buffer_benchmark_results_${Date.now()}.json`;
    await fs.writeFile(filename, JSON.stringify(resultsData, null, 2));
    console.log(`\n💾 Buffer benchmark results saved to: ${filename}`);
  }

  async cleanup() {
    if (this.ssdb) {
      console.log('\n🧹 Cleaning up buffer test data...');
      const formats = ['json', 'messagepack', 'protobuf'];
      
      const cleanupPromises = [];
      for (const format of formats) {
        for (let i = 0; i < this.testData.length; i++) {
          const key = `${format}_user_${i.toString().padStart(6, '0')}`;
          // Clean up both buffer and metadata keys
          cleanupPromises.push(
            Promise.race([
              this.ssdb.del(`${key}_buffer`).catch(() => {}),
              new Promise(resolve => setTimeout(resolve, 500))
            ])
          );
          cleanupPromises.push(
            Promise.race([
              this.ssdb.del(`${key}_meta`).catch(() => {}),
              new Promise(resolve => setTimeout(resolve, 500))
            ])
          );
        }
      }
      
      try {
        await Promise.all(cleanupPromises);
        console.log('✓ Buffer test data cleanup completed');
      } catch (err) {
        console.log('⚠️  Buffer cleanup completed with some timeouts');
      }
    }
  }

  async run() {
    try {
      console.log('🚀 Starting SSDB Buffer Operations Benchmark');
      console.log(`Sample size: ${this.sampleSize} objects`);
      console.log('Operations: setBuffer (with metadata) + getBuffer (with validation)');
      console.log('Formats: JSON, MessagePack, Protobuf\n');

      await this.initialize();
      this.generateSyntheticData();

      // Run benchmarks
      await this.benchmarkFormat('JSON', this.serializeJSON, this.deserializeJSON);
      await this.benchmarkFormat('MessagePack', this.serializeMessagePack, this.deserializeMessagePack);
      await this.benchmarkFormat('Protobuf', this.serializeProtobuf, this.deserializeProtobuf);

      // Display and save results
      const summary = this.displayResults();
      await this.saveResults(summary);

      await this.cleanup();
      
      // Close SSDB connection
      if (this.ssdb && typeof this.ssdb.close === 'function') {
        try {
          this.ssdb.close();
          console.log('✓ SSDB connection closed');
        } catch (err) {
          console.log('⚠️  SSDB connection close warning:', err.message);
        }
      }
      
      console.log('\n✅ Buffer operations benchmark completed successfully!');
      
    } catch (error) {
      console.error('\n❌ Buffer benchmark failed:', error);
      throw error;
    }
  }
}

// Run the buffer benchmark
if (require.main === module) {
  const benchmark = new SSDBBufferBenchmark();
  benchmark.run().catch(console.error);
}

module.exports = SSDBBufferBenchmark;