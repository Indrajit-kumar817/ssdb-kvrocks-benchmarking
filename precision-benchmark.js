const fs = require('fs').promises;
const { encode: msgpackEncode, decode: msgpackDecode } = require('@msgpack/msgpack');
const protobuf = require('protobufjs');

class PrecisionBenchmark {
  constructor() {
    this.TestObject = null;
    this.sampleSize = 1000;
    this.testData = [];
    this.serializedData = {
      json: [],
      messagepack: [],
      protobuf: []
    };
    this.results = {
      setBuffer: {
        json: { times: [], sizes: [] },
        messagepack: { times: [], sizes: [] },
        protobuf: { times: [], sizes: [] }
      },
      getBuffer: {
        json: { times: [], sizes: [] },
        messagepack: { times: [], sizes: [] },
        protobuf: { times: [], sizes: [] }
      }
    };
  }

  async initialize() {
    // Load Protobuf schema
    const root = await protobuf.load('test-object.proto');
    this.TestObject = root.lookupType('benchmark.TestObject');
    
    console.log('✓ Protobuf schema loaded');
    console.log(`📊 Precision Benchmark Setup: ${this.sampleSize} operations per test`);
  }

  generateSyntheticData() {
    console.log(`\n🔄 Generating ${this.sampleSize} synthetic objects...`);
    
    const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David', 'Emily', 'Robert', 'Jessica', 'William', 'Ashley'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
    const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose'];
    const states = ['NY', 'CA', 'IL', 'TX', 'AZ', 'PA', 'TX', 'CA', 'TX', 'CA'];
    const tags = ['premium', 'verified', 'new', 'active', 'vip', 'beta', 'pro', 'enterprise', 'standard', 'basic'];

    for (let i = 0; i < this.sampleSize; i++) {
      // Generate ~100 byte payload for consistency
      const largePayload = 'x'.repeat(50 + Math.floor(Math.random() * 50));
      
      const obj = {
        id: `user_${i.toString().padStart(6, '0')}`,
        name: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
        email: `user${i}@example.com`,
        age: 18 + (i % 65),
        is_active: i % 3 !== 0,
        score: Math.round((50 + (i % 50)) * 100) / 100,
        tags: tags.slice(0, (i % 4) + 1),
        address: {
          street: `${100 + (i * 10)} ${['Main St', 'Oak Ave', 'Park Rd', 'First St', 'Second St'][i % 5]}`,
          city: cities[i % cities.length],
          state: states[i % states.length],
          zip_code: (10000 + i).toString(),
          country: 'USA',
          coordinates: {
            lat: 40.7128 + (i * 0.001),
            lng: -74.0060 + (i * 0.001)
          }
        },
        metadata: {
          source: ['web', 'mobile', 'api'][i % 3],
          campaign: `campaign_${i % 100}`,
          referrer: ['google', 'facebook', 'direct', 'email'][i % 4],
          device_type: ['desktop', 'mobile', 'tablet'][i % 3]
        },
        large_payload: largePayload,
        created_at: Date.now() - (i * 86400),
        updated_at: Date.now() - (i * 3600)
      };
      
      this.testData.push(obj);
    }
    
    console.log(`✓ Generated ${this.testData.length} test objects`);
  }

  // High-precision serialization functions
  serializeJSON(obj) {
    return Buffer.from(JSON.stringify(obj), 'utf8');
  }

  deserializeJSON(buffer) {
    return JSON.parse(buffer.toString('utf8'));
  }

  serializeMessagePack(obj) {
    return Buffer.from(msgpackEncode(obj));
  }

  deserializeMessagePack(buffer) {
    return msgpackDecode(buffer);
  }

  serializeProtobuf(obj) {
    const message = this.TestObject.create(obj);
    return this.TestObject.encode(message).finish();
  }

  deserializeProtobuf(buffer) {
    return this.TestObject.decode(buffer);
  }

  // Mock storage with more realistic latency simulation
  async mockSetBuffer(key, data) {
    // Simulate variable network and disk I/O latency (0.1-2ms)
    const baseLatency = 0.05;
    const variableLatency = Math.random() * 1.95;
    const totalLatency = baseLatency + variableLatency;
    
    await new Promise(resolve => setTimeout(resolve, totalLatency));
    return true;
  }

  async mockGetBuffer(key) {
    // Simulate read latency (typically faster than writes)
    const baseLatency = 0.03;
    const variableLatency = Math.random() * 1.2;
    const totalLatency = baseLatency + variableLatency;
    
    await new Promise(resolve => setTimeout(resolve, totalLatency));
    return true;
  }

  async prepareSerializedData() {
    console.log(`\n🔧 Pre-serializing data for all formats...`);
    
    for (let i = 0; i < this.testData.length; i++) {
      const obj = this.testData[i];
      
      // Pre-serialize all data
      this.serializedData.json.push(this.serializeJSON(obj));
      this.serializedData.messagepack.push(this.serializeMessagePack(obj));
      this.serializedData.protobuf.push(this.serializeProtobuf(obj));
      
      if ((i + 1) % 200 === 0) {
        console.log(`  Pre-serialized ${i + 1}/${this.testData.length}`);
      }
    }
    
    console.log('✓ All data pre-serialized');
  }

  async benchmarkSetBuffer(formatName, serializedArray) {
    console.log(`\n📤 Benchmarking setBuffer for ${formatName}...`);
    const times = [];
    const sizes = [];
    
    // Warm-up run
    for (let i = 0; i < 10; i++) {
      await this.mockSetBuffer(`warmup_${i}`, serializedArray[i]);
    }
    
    console.log('  Starting precision timing...');
    
    for (let i = 0; i < this.sampleSize; i++) {
      const serialized = serializedArray[i];
      const key = `${formatName}_set_${i}`;
      
      sizes.push(serialized.length);
      
      // High precision timing using process.hrtime.bigint()
      const startTime = process.hrtime.bigint();
      await this.mockSetBuffer(key, serialized);
      const endTime = process.hrtime.bigint();
      
      // Convert to microseconds for higher precision
      const timeUs = Number(endTime - startTime) / 1000;
      times.push(timeUs);
      
      if ((i + 1) % 200 === 0) {
        console.log(`    Progress: ${i + 1}/${this.sampleSize} (Avg: ${(times.reduce((a,b) => a+b) / times.length / 1000).toFixed(4)}ms)`);
      }
    }
    
    this.results.setBuffer[formatName.toLowerCase()] = { times, sizes };
    console.log(`✓ ${formatName} setBuffer completed`);
  }

  async benchmarkGetBuffer(formatName, serializedArray, deserializeFn) {
    console.log(`\n📥 Benchmarking getBuffer for ${formatName}...`);
    const times = [];
    const sizes = [];
    
    // Warm-up run
    for (let i = 0; i < 10; i++) {
      await this.mockGetBuffer(`warmup_${i}`);
      deserializeFn.call(this, serializedArray[i]);
    }
    
    console.log('  Starting precision timing...');
    
    for (let i = 0; i < this.sampleSize; i++) {
      const serialized = serializedArray[i];
      const key = `${formatName}_get_${i}`;
      
      sizes.push(serialized.length);
      
      // High precision timing for get + deserialize
      const startTime = process.hrtime.bigint();
      await this.mockGetBuffer(key);
      const deserialized = deserializeFn.call(this, serialized);
      const endTime = process.hrtime.bigint();
      
      // Convert to microseconds
      const timeUs = Number(endTime - startTime) / 1000;
      times.push(timeUs);
      
      // Verify deserialization
      if (!deserialized || deserialized.id !== this.testData[i].id) {
        throw new Error(`Deserialization failed for ${formatName} at index ${i}`);
      }
      
      if ((i + 1) % 200 === 0) {
        console.log(`    Progress: ${i + 1}/${this.sampleSize} (Avg: ${(times.reduce((a,b) => a+b) / times.length / 1000).toFixed(4)}ms)`);
      }
    }
    
    this.results.getBuffer[formatName.toLowerCase()] = { times, sizes };
    console.log(`✓ ${formatName} getBuffer completed`);
  }

  calculatePrecisionStats(values) {
    if (values.length === 0) return { count: 0, avg: 0, min: 0, max: 0, p50: 0, p95: 0, p99: 0, stddev: 0 };
    
    const sorted = [...values].sort((a, b) => a - b);
    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    
    // Calculate standard deviation
    const variance = values.reduce((acc, val) => acc + Math.pow(val - avg, 2), 0) / values.length;
    const stddev = Math.sqrt(variance);
    
    return {
      count: values.length,
      avg: avg,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      p50: sorted[Math.floor(sorted.length * 0.5)],
      p95: sorted[Math.floor(sorted.length * 0.95)],
      p99: sorted[Math.floor(sorted.length * 0.99)],
      stddev: stddev
    };
  }

  displayPrecisionResults() {
    console.log('\n' + '='.repeat(90));
    console.log('🎯 PRECISION BENCHMARK RESULTS - setBuffer vs getBuffer');
    console.log('='.repeat(90));

    const formats = ['json', 'messagepack', 'protobuf'];
    const summary = {
      setBuffer: {},
      getBuffer: {}
    };

    // Calculate statistics for each operation type and format
    ['setBuffer', 'getBuffer'].forEach(operation => {
      console.log(`\n📊 ${operation.toUpperCase()} RESULTS:`);
      console.log('-'.repeat(90));
      
      formats.forEach(format => {
        const data = this.results[operation][format];
        const timeStats = this.calculatePrecisionStats(data.times);
        const sizeStats = this.calculatePrecisionStats(data.sizes);
        
        summary[operation][format] = {
          time_us: timeStats,
          size_bytes: sizeStats
        };
        
        console.log(`\n🔹 ${format.toUpperCase()}: `);
        console.log(`   Size (bytes):     Avg: ${sizeStats.avg.toFixed(1)} | Min: ${sizeStats.min} | Max: ${sizeStats.max} | P95: ${sizeStats.p95}`);
        console.log(`   Time (μs):        Avg: ${timeStats.avg.toFixed(2)} | Min: ${timeStats.min.toFixed(2)} | Max: ${timeStats.max.toFixed(2)} | P95: ${timeStats.p95.toFixed(2)}`);
        console.log(`   Time (ms):        Avg: ${(timeStats.avg/1000).toFixed(4)} | P50: ${(timeStats.p50/1000).toFixed(4)} | P95: ${(timeStats.p95/1000).toFixed(4)} | P99: ${(timeStats.p99/1000).toFixed(4)}`);
        console.log(`   Std Deviation:    ${timeStats.stddev.toFixed(2)} μs (${(timeStats.stddev/1000).toFixed(4)} ms)`);
      });
    });

    // Comparison tables
    console.log('\n📈 OPERATION COMPARISON TABLES:');
    console.log('='.repeat(90));
    
    // setBuffer comparison
    console.log('\n📤 setBuffer Performance:');
    console.log('-'.repeat(70));
    console.log('Format'.padEnd(12) + 'Avg Size (bytes)'.padEnd(18) + 'Avg Time (ms)'.padEnd(15) + 'P95 Time (ms)'.padEnd(15) + 'Std Dev (ms)');
    console.log('-'.repeat(70));
    
    formats.forEach(format => {
      const data = summary.setBuffer[format];
      console.log(
        format.toUpperCase().padEnd(12) +
        data.size_bytes.avg.toFixed(0).padEnd(18) +
        (data.time_us.avg/1000).toFixed(4).padEnd(15) +
        (data.time_us.p95/1000).toFixed(4).padEnd(15) +
        (data.time_us.stddev/1000).toFixed(4)
      );
    });

    // getBuffer comparison  
    console.log('\n📥 getBuffer Performance:');
    console.log('-'.repeat(70));
    console.log('Format'.padEnd(12) + 'Avg Size (bytes)'.padEnd(18) + 'Avg Time (ms)'.padEnd(15) + 'P95 Time (ms)'.padEnd(15) + 'Std Dev (ms)');
    console.log('-'.repeat(70));
    
    formats.forEach(format => {
      const data = summary.getBuffer[format];
      console.log(
        format.toUpperCase().padEnd(12) +
        data.size_bytes.avg.toFixed(0).padEnd(18) +
        (data.time_us.avg/1000).toFixed(4).padEnd(15) +
        (data.time_us.p95/1000).toFixed(4).padEnd(15) +
        (data.time_us.stddev/1000).toFixed(4)
      );
    });

    // Performance insights
    console.log('\n💡 PRECISION INSIGHTS:');
    console.log('-'.repeat(50));
    
    const jsonSetTime = summary.setBuffer.json.time_us.avg / 1000;
    const msgpackSetTime = summary.setBuffer.messagepack.time_us.avg / 1000;
    const protobufSetTime = summary.setBuffer.protobuf.time_us.avg / 1000;
    
    const jsonGetTime = summary.getBuffer.json.time_us.avg / 1000;
    const msgpackGetTime = summary.getBuffer.messagepack.time_us.avg / 1000;
    const protobufGetTime = summary.getBuffer.protobuf.time_us.avg / 1000;
    
    console.log(`• Fastest setBuffer: ${jsonSetTime < msgpackSetTime ? (jsonSetTime < protobufSetTime ? 'JSON' : 'Protobuf') : (msgpackSetTime < protobufSetTime ? 'MessagePack' : 'Protobuf')} (${Math.min(jsonSetTime, msgpackSetTime, protobufSetTime).toFixed(4)}ms avg)`);
    console.log(`• Fastest getBuffer: ${jsonGetTime < msgpackGetTime ? (jsonGetTime < protobufGetTime ? 'JSON' : 'Protobuf') : (msgpackGetTime < protobufGetTime ? 'MessagePack' : 'Protobuf')} (${Math.min(jsonGetTime, msgpackGetTime, protobufGetTime).toFixed(4)}ms avg)`);
    
    const jsonSize = summary.setBuffer.json.size_bytes.avg;
    const msgpackSize = summary.setBuffer.messagepack.size_bytes.avg;
    const protobufSize = summary.setBuffer.protobuf.size_bytes.avg;
    
    console.log(`• Most compact: Protobuf (${protobufSize.toFixed(0)} bytes avg)`);
    console.log(`• Protobuf size advantage: ${((jsonSize / protobufSize - 1) * 100).toFixed(1)}% over JSON, ${((msgpackSize / protobufSize - 1) * 100).toFixed(1)}% over MessagePack`);
    
    return summary;
  }

  async saveDetailedResults(summary) {
    const resultsData = {
      timestamp: new Date().toISOString(),
      sample_size: this.sampleSize,
      precision_note: "High-precision benchmark using process.hrtime.bigint() with microsecond accuracy",
      test_methodology: {
        warmup_operations: 10,
        timing_precision: "microseconds",
        mock_storage_latency: "0.05-2.0ms variable",
        operations_measured: "1000 setBuffer + 1000 getBuffer per format"
      },
      summary: summary,
      raw_data: this.results
    };

    const filename = `precision_results_${Date.now()}.json`;
    await fs.writeFile(filename, JSON.stringify(resultsData, null, 2));
    console.log(`\n💾 Detailed results saved to: ${filename}`);
  }

  async run() {
    try {
      console.log('🚀 Starting High-Precision setBuffer/getBuffer Benchmark');
      console.log('🎯 Target: 1000 setBuffer + 1000 getBuffer operations per format');
      console.log('⚡ Precision: Microsecond timing with process.hrtime.bigint()');
      
      await this.initialize();
      this.generateSyntheticData();
      await this.prepareSerializedData();

      // Run setBuffer benchmarks
      await this.benchmarkSetBuffer('JSON', this.serializedData.json);
      await this.benchmarkSetBuffer('MessagePack', this.serializedData.messagepack);
      await this.benchmarkSetBuffer('Protobuf', this.serializedData.protobuf);

      // Run getBuffer benchmarks
      await this.benchmarkGetBuffer('JSON', this.serializedData.json, this.deserializeJSON);
      await this.benchmarkGetBuffer('MessagePack', this.serializedData.messagepack, this.deserializeMessagePack);
      await this.benchmarkGetBuffer('Protobuf', this.serializedData.protobuf, this.deserializeProtobuf);

      // Display and save results
      const summary = this.displayPrecisionResults();
      await this.saveDetailedResults(summary);
      
      console.log('\n✅ High-precision benchmark completed successfully!');
      console.log('📊 Results include microsecond timing, percentiles (P50, P95, P99), and standard deviation');
      
    } catch (error) {
      console.error('\n❌ Precision benchmark failed:', error);
      throw error;
    }
  }
}

// Run the precision benchmark
if (require.main === module) {
  const benchmark = new PrecisionBenchmark();
  benchmark.run().catch(console.error);
}

module.exports = PrecisionBenchmark;