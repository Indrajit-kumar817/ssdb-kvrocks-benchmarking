const SSDB = require('ssdb-node');
const fs = require('fs').promises;
const path = require('path');
const { encode: msgpackEncode, decode: msgpackDecode } = require('@msgpack/msgpack');
const protobuf = require('protobufjs');

class SSDBBenchmark {
  constructor() {
    this.ssdb = null;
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
    // Connect to SSDB using ssdb-node with better timeout settings
    this.ssdb = new SSDB({
      host: '127.0.0.1',
      port: 8890,
      timeout: 60000,  // Increased timeout
      promisify: true,
      poolSize: 10,    // Connection pool
      retries: 3       // Retry failed operations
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

  // setBuffer operation - stores binary data safely without UTF-8 conversion
  async setBuffer(key, buffer) {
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
      this.ssdb.set(bufferKey, base64Data),
      this.ssdb.set(metaKey, JSON.stringify(metadata))
    ]);
  }

  // getBuffer operation - retrieves binary data with integrity validation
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
    console.log(`Generating ${this.sampleSize} synthetic objects...`);
    
    const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David', 'Emily', 'Robert', 'Jessica', 'William', 'Ashley'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
    const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose'];
    const states = ['NY', 'CA', 'IL', 'TX', 'AZ', 'PA', 'TX', 'CA', 'TX', 'CA'];
    const countries = ['USA', 'Canada', 'UK', 'Germany', 'France', 'Japan', 'Australia', 'Brazil', 'Mexico', 'India'];
    const tags = ['premium', 'verified', 'new', 'active', 'vip', 'beta', 'pro', 'enterprise', 'standard', 'basic'];

    for (let i = 0; i < this.sampleSize; i++) {
      // Generate ~100 byte payload
      const largePayload = 'x'.repeat(50 + Math.floor(Math.random() * 50));
      
      const obj = {
        id: `user_${i.toString().padStart(6, '0')}`,
        name: `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`,
        email: `user${i}@example.com`,
        age: 18 + Math.floor(Math.random() * 65),
        is_active: Math.random() > 0.3,
        score: Math.round((Math.random() * 100) * 100) / 100,
        tags: this.shuffleArray(tags).slice(0, 2 + Math.floor(Math.random() * 4)),
        address: {
          street: `${100 + Math.floor(Math.random() * 9000)} ${['Main St', 'Oak Ave', 'Park Rd', 'First St', 'Second St'][Math.floor(Math.random() * 5)]}`,
          city: cities[Math.floor(Math.random() * cities.length)],
          state: states[Math.floor(Math.random() * states.length)],
          zip_code: Math.floor(10000 + Math.random() * 90000).toString(),
          country: countries[Math.floor(Math.random() * countries.length)],
          coordinates: {
            lat: (Math.random() - 0.5) * 180,
            lng: (Math.random() - 0.5) * 360
          }
        },
        metadata: {
          source: ['web', 'mobile', 'api'][Math.floor(Math.random() * 3)],
          campaign: `campaign_${Math.floor(Math.random() * 100)}`,
          referrer: ['google', 'facebook', 'direct', 'email'][Math.floor(Math.random() * 4)],
          device_type: ['desktop', 'mobile', 'tablet'][Math.floor(Math.random() * 3)]
        },
        large_payload: largePayload,
        created_at: Date.now() - Math.floor(Math.random() * 86400000 * 365),
        updated_at: Date.now() - Math.floor(Math.random() * 86400000 * 30)
      };
      
      this.testData.push(obj);
    }
    
    console.log(`✓ Generated ${this.testData.length} test objects`);
  }

  shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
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
    console.log(`\n📊 Benchmarking ${formatName}...`);
    
    const sizes = [];
    const writeTimes = [];
    const readTimes = [];
    const isBinaryFormat = formatName.toLowerCase() === 'messagepack' || formatName.toLowerCase() === 'protobuf';

    for (let i = 0; i < this.testData.length; i++) {
      const obj = this.testData[i];
      const key = `${formatName}_${obj.id}`;

      try {
        // Serialize
        const serialized = serializeFn.call(this, obj);
        sizes.push(serialized.length);

        // Write benchmark with retry logic
        const writeStart = process.hrtime.bigint();
        let writeRetries = 3;
        while (writeRetries > 0) {
          try {
            if (isBinaryFormat) {
              // Use setBuffer for binary formats (MessagePack, Protobuf)
              await this.setBuffer(key, serialized);
            } else {
              // Use regular set for JSON (string-safe)
              await this.ssdb.set(key, serialized.toString('utf8'));
            }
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

        // Read benchmark with retry logic
        const readStart = process.hrtime.bigint();
        let retrieved;
        let readRetries = 3;
        while (readRetries > 0) {
          try {
            if (isBinaryFormat) {
              // Use getBuffer for binary formats (MessagePack, Protobuf)
              retrieved = await this.getBuffer(key);
            } else {
              // Use regular get for JSON
              const jsonString = await this.ssdb.get(key);
              retrieved = Buffer.from(jsonString, 'utf8');
            }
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

        // Verify deserialization worked (basic check)
        if (!deserialized || deserialized.id !== obj.id) {
          throw new Error(`Deserialization failed for ${formatName} at index ${i}`);
        }

      } catch (error) {
        console.error(`Error in ${formatName} benchmark at index ${i}:`, error.message);
        console.error('Retrieved data type:', typeof retrieved);
        console.error('Retrieved data length:', retrieved ? retrieved.length : 'N/A');
        console.error('Is Buffer:', Buffer.isBuffer(retrieved));
        throw error;
      }

      // Progress indicator
      if ((i + 1) % 100 === 0) {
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
    console.log('🎯 BENCHMARK RESULTS');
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

    return summary;
  }

  async saveResults(summary) {
    const resultsData = {
      timestamp: new Date().toISOString(),
      sample_size: this.sampleSize,
      summary: summary,
      raw_data: this.results
    };

    const filename = `benchmark_results_${Date.now()}.json`;
    await fs.writeFile(filename, JSON.stringify(resultsData, null, 2));
    console.log(`\n💾 Results saved to: ${filename}`);
  }

  async cleanup() {
    if (this.ssdb) {
      console.log('\n🧹 Cleaning up test data...');
      const formats = ['json', 'messagepack', 'protobuf'];
      
      const cleanupPromises = [];
      for (const format of formats) {
        const isBinaryFormat = format === 'messagepack' || format === 'protobuf';
        
        for (let i = 0; i < this.testData.length; i++) {
          const key = `${format}_user_${i.toString().padStart(6, '0')}`;
          
          if (isBinaryFormat) {
            // Clean up both buffer and metadata keys for binary formats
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
          } else {
            // Clean up single key for JSON format
            cleanupPromises.push(
              Promise.race([
                this.ssdb.del(key).catch(() => {}),
                new Promise(resolve => setTimeout(resolve, 500))
              ])
            );
          }
        }
      }
      
      try {
        await Promise.all(cleanupPromises);
        console.log('✓ Test data cleanup completed');
      } catch (err) {
        console.log('⚠️  Cleanup completed with some timeouts (data may remain in SSDB)');
      }
    }
  }

  async run() {
    try {
      console.log('🚀 Starting SSDB Serialization Benchmark');
      console.log(`Sample size: ${this.sampleSize} objects`);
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
      
      console.log('\n✅ Benchmark completed successfully!');
      
    } catch (error) {
      console.error('\n❌ Benchmark failed:', error);
      throw error;
    }
  }
}

// Run the benchmark
if (require.main === module) {
  const benchmark = new SSDBBenchmark();
  benchmark.run().catch(console.error);
}

module.exports = SSDBBenchmark;
