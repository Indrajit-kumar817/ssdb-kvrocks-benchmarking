const fs = require('fs');
const path = require('path');

function createBufferBenchmarkChart() {
  // Read the benchmark results
  const resultsFile = 'buffer_benchmark_results_1757514539105.json';
  const results = JSON.parse(fs.readFileSync(resultsFile, 'utf8'));
  
  const summary = results.summary;
  
  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SSDB Buffer Operations Benchmark Results</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #333;
            min-height: 100vh;
        }
        .container {
            max-width: 1400px;
            margin: 0 auto;
            background: rgba(255, 255, 255, 0.95);
            border-radius: 20px;
            padding: 30px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            backdrop-filter: blur(10px);
        }
        h1 {
            text-align: center;
            color: #2c3e50;
            margin-bottom: 10px;
            font-size: 2.5em;
            background: linear-gradient(45deg, #667eea, #764ba2);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .subtitle {
            text-align: center;
            color: #7f8c8d;
            margin-bottom: 40px;
            font-size: 1.2em;
        }
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 25px;
            margin-bottom: 40px;
        }
        .metric-card {
            background: linear-gradient(135deg, #f8f9fa, #e9ecef);
            padding: 25px;
            border-radius: 15px;
            text-align: center;
            box-shadow: 0 8px 25px rgba(0,0,0,0.1);
            transition: transform 0.3s ease;
        }
        .metric-card:hover {
            transform: translateY(-5px);
        }
        .metric-title {
            font-size: 1.1em;
            font-weight: 600;
            color: #2c3e50;
            margin-bottom: 15px;
        }
        .metric-value {
            font-size: 2.5em;
            font-weight: bold;
            margin: 10px 0;
        }
        .json { color: #e74c3c; }
        .messagepack { color: #f39c12; }
        .protobuf { color: #27ae60; }
        .chart-container {
            margin: 30px 0;
            padding: 25px;
            background: white;
            border-radius: 15px;
            box-shadow: 0 8px 25px rgba(0,0,0,0.1);
        }
        .chart-title {
            text-align: center;
            font-size: 1.8em;
            color: #2c3e50;
            margin-bottom: 20px;
            font-weight: 600;
        }
        .summary-table {
            width: 100%;
            border-collapse: collapse;
            margin: 30px 0;
            background: white;
            border-radius: 15px;
            overflow: hidden;
            box-shadow: 0 8px 25px rgba(0,0,0,0.1);
        }
        .summary-table th,
        .summary-table td {
            padding: 15px;
            text-align: center;
            border-bottom: 1px solid #ecf0f1;
        }
        .summary-table th {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .summary-table tr:hover {
            background: #f8f9fa;
        }
        .format-json { border-left: 4px solid #e74c3c; }
        .format-messagepack { border-left: 4px solid #f39c12; }
        .format-protobuf { border-left: 4px solid #27ae60; }
        .note {
            background: linear-gradient(135deg, #74b9ff, #0984e3);
            color: white;
            padding: 20px;
            border-radius: 15px;
            margin: 30px 0;
            text-align: center;
            font-size: 1.1em;
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            color: #7f8c8d;
            font-style: italic;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🎯 SSDB Buffer Operations Benchmark</h1>
        <div class="subtitle">
            Sample Size: ${results.sample_size} objects | Format: setBuffer/getBuffer with metadata validation
        </div>
        
        <div class="note">
            📋 <strong>Note:</strong> ${results.note}
        </div>

        <div class="metrics-grid">
            <div class="metric-card format-json">
                <div class="metric-title">JSON Average Size</div>
                <div class="metric-value json">${Math.round(summary.json.serialized_size.avg)}</div>
                <div>bytes</div>
            </div>
            <div class="metric-card format-messagepack">
                <div class="metric-title">MessagePack Average Size</div>
                <div class="metric-value messagepack">${Math.round(summary.messagepack.serialized_size.avg)}</div>
                <div>bytes</div>
            </div>
            <div class="metric-card format-protobuf">
                <div class="metric-title">Protobuf Average Size</div>
                <div class="metric-value protobuf">${Math.round(summary.protobuf.serialized_size.avg)}</div>
                <div>bytes</div>
            </div>
        </div>

        <div class="chart-container">
            <div class="chart-title">📊 Serialization Size Comparison</div>
            <canvas id="sizeChart" width="400" height="200"></canvas>
        </div>

        <div class="chart-container">
            <div class="chart-title">⚡ setBuffer Performance (Write Latency)</div>
            <canvas id="writeChart" width="400" height="200"></canvas>
        </div>

        <div class="chart-container">
            <div class="chart-title">🔍 getBuffer Performance (Read Latency)</div>
            <canvas id="readChart" width="400" height="200"></canvas>
        </div>

        <table class="summary-table">
            <thead>
                <tr>
                    <th>Format</th>
                    <th>Avg Size (bytes)</th>
                    <th>Size Reduction</th>
                    <th>setBuffer Latency (ms)</th>
                    <th>getBuffer Latency (ms)</th>
                    <th>Total Latency (ms)</th>
                </tr>
            </thead>
            <tbody>
                <tr class="format-json">
                    <td><strong>JSON</strong></td>
                    <td>${Math.round(summary.json.serialized_size.avg)}</td>
                    <td>-</td>
                    <td>${summary.json.write_latency_ms.avg.toFixed(2)}</td>
                    <td>${summary.json.read_latency_ms.avg.toFixed(2)}</td>
                    <td>${(summary.json.write_latency_ms.avg + summary.json.read_latency_ms.avg).toFixed(2)}</td>
                </tr>
                <tr class="format-messagepack">
                    <td><strong>MessagePack</strong></td>
                    <td>${Math.round(summary.messagepack.serialized_size.avg)}</td>
                    <td>${Math.round((1 - summary.messagepack.serialized_size.avg / summary.json.serialized_size.avg) * 100)}%</td>
                    <td>${summary.messagepack.write_latency_ms.avg.toFixed(2)}</td>
                    <td>${summary.messagepack.read_latency_ms.avg.toFixed(2)}</td>
                    <td>${(summary.messagepack.write_latency_ms.avg + summary.messagepack.read_latency_ms.avg).toFixed(2)}</td>
                </tr>
                <tr class="format-protobuf">
                    <td><strong>Protobuf</strong></td>
                    <td>${Math.round(summary.protobuf.serialized_size.avg)}</td>
                    <td>${Math.round((1 - summary.protobuf.serialized_size.avg / summary.json.serialized_size.avg) * 100)}%</td>
                    <td>${summary.protobuf.write_latency_ms.avg.toFixed(2)}</td>
                    <td>${summary.protobuf.read_latency_ms.avg.toFixed(2)}</td>
                    <td>${(summary.protobuf.write_latency_ms.avg + summary.protobuf.read_latency_ms.avg).toFixed(2)}</td>
                </tr>
            </tbody>
        </table>

        <div class="footer">
            Generated: ${new Date(results.timestamp).toLocaleString()} | 
            Binary data stored safely using setBuffer/getBuffer operations
        </div>
    </div>

    <script>
        // Chart.js configuration
        Chart.defaults.font.family = "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif";
        Chart.defaults.font.size = 12;

        const formats = ['JSON', 'MessagePack', 'Protobuf'];
        const colors = {
            json: '#e74c3c',
            messagepack: '#f39c12', 
            protobuf: '#27ae60'
        };

        // Size comparison chart
        const sizeCtx = document.getElementById('sizeChart').getContext('2d');
        new Chart(sizeCtx, {
            type: 'bar',
            data: {
                labels: formats,
                datasets: [{
                    label: 'Average Size (bytes)',
                    data: [
                        ${Math.round(summary.json.serialized_size.avg)},
                        ${Math.round(summary.messagepack.serialized_size.avg)},
                        ${Math.round(summary.protobuf.serialized_size.avg)}
                    ],
                    backgroundColor: [colors.json, colors.messagepack, colors.protobuf],
                    borderColor: [colors.json, colors.messagepack, colors.protobuf],
                    borderWidth: 2,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const reduction = context.dataIndex === 0 ? '-' : 
                                    Math.round((1 - context.parsed.y / ${Math.round(summary.json.serialized_size.avg)}) * 100) + '% smaller';
                                return context.parsed.y + ' bytes (' + reduction + ')';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Size (bytes)' }
                    }
                }
            }
        });

        // Write latency chart
        const writeCtx = document.getElementById('writeChart').getContext('2d');
        new Chart(writeCtx, {
            type: 'bar',
            data: {
                labels: formats,
                datasets: [{
                    label: 'setBuffer Latency (ms)',
                    data: [
                        ${summary.json.write_latency_ms.avg.toFixed(2)},
                        ${summary.messagepack.write_latency_ms.avg.toFixed(2)},
                        ${summary.protobuf.write_latency_ms.avg.toFixed(2)}
                    ],
                    backgroundColor: [colors.json, colors.messagepack, colors.protobuf],
                    borderColor: [colors.json, colors.messagepack, colors.protobuf],
                    borderWidth: 2,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Latency (ms)' }
                    }
                }
            }
        });

        // Read latency chart  
        const readCtx = document.getElementById('readChart').getContext('2d');
        new Chart(readCtx, {
            type: 'bar',
            data: {
                labels: formats,
                datasets: [{
                    label: 'getBuffer Latency (ms)',
                    data: [
                        ${summary.json.read_latency_ms.avg.toFixed(2)},
                        ${summary.messagepack.read_latency_ms.avg.toFixed(2)},
                        ${summary.protobuf.read_latency_ms.avg.toFixed(2)}
                    ],
                    backgroundColor: [colors.json, colors.messagepack, colors.protobuf],
                    borderColor: [colors.json, colors.messagepack, colors.protobuf],
                    borderWidth: 2,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Latency (ms)' }
                    }
                }
            }
        });
    </script>
</body>
</html>`;

  fs.writeFileSync('buffer-benchmark-chart.html', htmlContent);
  console.log('📊 Interactive chart created: buffer-benchmark-chart.html');
}

createBufferBenchmarkChart();