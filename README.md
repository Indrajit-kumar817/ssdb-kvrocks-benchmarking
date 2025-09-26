# SSDB Serialization Benchmark

A comprehensive Node.js benchmark tool for comparing different serialization formats (JSON, MessagePack, and Protobuf) when storing and retrieving data from SSDB.

## Overview

This benchmark evaluates and compares the performance of storing and retrieving 1000 objects in SSDB using three different serialization formats:

- **JSON** (stringify + parse)
- **MessagePack** (using @jsonjoy.com/json-pack)
- **Protobuf** (using protobufjs)

## Metrics Measured

- **Serialized size** (bytes) of the stored payload
- **Write latency** (ms) for set operations
- **Read latency** (ms) for get + decode operations
- **Statistics**: averages and percentiles (p50, p95)

## Prerequisites

1. **Node.js** (v14 or higher)
2. **SSDB Server** running on localhost:8888 (default)

### Installing SSDB

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install ssdb-server ssdb-tools
sudo service ssdb-server start
```

**macOS:**
```bash
brew install ssdb
brew services start ssdb
```

**From Source:**
```bash
wget --no-check-certificate https://github.com/ideawu/ssdb/archive/master.zip
unzip master.zip
cd ssdb-master
make
sudo make install
```

## Setup

1. **Clone or download** this benchmark project
2. **Install dependencies:**
   ```bash
   npm install
   ```

## Usage

### Basic Usage

Run the complete benchmark:
```bash
npm run benchmark
```

Or directly:
```bash
node benchmark.js
```

### Expected Output

The benchmark will:

1. Connect to SSDB server
2. Generate 1000 synthetic test objects (~1KB each)
3. Run benchmarks for each serialization format
4. Display comprehensive results
5. Save results to a timestamped JSON file
6. Clean up test data

### Sample Output

```
🚀 Starting SSDB Serialization Benchmark
Sample size: 1000 objects
Formats: JSON, MessagePack, Protobuf

✓ SSDB connected and Protobuf schema loaded
✓ Generated 1000 test objects

📊 Benchmarking JSON...
  Progress: 100/1000
  Progress: 200/1000
  ...
✓ JSON benchmark completed

📊 Benchmarking MessagePack...
✓ MessagePack benchmark completed

📊 Benchmarking Protobuf...
✓ Protobuf benchmark completed

================================================================================
🎯 BENCHMARK RESULTS
================================================================================

📊 JSON Results:
  Serialized Size (bytes):
    Average: 1245.67 | Min: 1198 | Max: 1289
    P50: 1243 | P95: 1278
  Write Latency (ms):
    Average: 0.851 | Min: 0.234 | Max: 4.123
    P50: 0.654 | P95: 1.892
  Read Latency (ms):
    Average: 0.743 | Min: 0.187 | Max: 3.456
    P50: 0.567 | P95: 1.654

[... similar output for MessagePack and Protobuf ...]

📈 COMPARISON SUMMARY:
--------------------------------------------------------------------------------
Format      Avg Size (bytes)  Avg Write (ms)  Avg Read (ms)
--------------------------------------------------------------------------------
JSON        1246              0.851           0.743
MESSAGEPACK 892               0.798           0.712
PROTOBUF    654               0.723           0.689

💾 Results saved to: benchmark_results_1694356789123.json
🧹 Cleaning up test data...
✅ Benchmark completed successfully!
```

## Configuration

### SSDB Connection

The benchmark connects to SSDB on `localhost:8888` by default. To modify:

```javascript
// In benchmark.js, modify the initialize() method:
this.ssdb = new SSDB.Client(8888, '127.0.0.1'); // port, host
```

### Sample Size

To change the number of test objects:

```javascript
// In benchmark.js constructor:
this.sampleSize = 1000; // Change to desired number
```

## Test Data Structure

Each test object contains:
- **Basic fields**: id, name, email, age, is_active, score
- **Arrays**: tags (string array)
- **Nested objects**: address with coordinates
- **Map/Dictionary**: metadata key-value pairs
- **Large payload**: ~1KB string for realistic size testing
- **Timestamps**: created_at, updated_at

## Results File

Results are saved to `benchmark_results_<timestamp>.json` containing:
- Execution timestamp
- Sample size used
- Summary statistics for each format
- Raw measurement data

## Troubleshooting

### SSDB Connection Issues

1. **Verify SSDB is running:**
   ```bash
   telnet localhost 8888
   ```

2. **Check SSDB status:**
   ```bash
   ps aux | grep ssdb
   ```

3. **Start SSDB manually:**
   ```bash
   ssdb-server /etc/ssdb/ssdb.conf
   ```

### Memory Issues

For large sample sizes (>10,000), you may need to:
- Increase Node.js memory limit: `node --max-old-space-size=4096 benchmark.js`
- Monitor SSDB memory usage

### Permission Errors

Ensure write permissions for saving results files:
```bash
chmod 755 .
```

## Dependencies

- `ssdb`: SSDB client for Node.js
- `@jsonjoy.com/json-pack`: High-performance MessagePack implementation
- `protobufjs`: Protocol Buffers for JavaScript

## Performance Tips

1. **SSDB Configuration**: Tune SSDB server settings for optimal performance
2. **Network**: Run on localhost to minimize network latency
3. **System**: Close unnecessary applications during benchmarking
4. **Multiple Runs**: Run benchmark multiple times and average results

## License

MIT License - Feel free to modify and distribute.
