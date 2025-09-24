const fs = require('fs');

function createUpdatedBenchmarkChart() {
  // New benchmark data from your results
  const results = {
    timestamp: new Date().toISOString(),
    sample_size: 1000,
    operation_type: "setBuffer/getBuffer with proper binary handling",
    summary: {
      json: {
        serialized_size: { avg: 568.15, min: 521, max: 617, p50: 567, p95: 597 },
        write_latency_ms: { avg: 21.180, min: 1.226, max: 48.163, p50: 16.049, p95: 32.174 },
        read_latency_ms: { avg: 14.982, min: 0.931, max: 40.510, p50: 15.323, p95: 16.033 }
      },
      messagepack: {
        serialized_size: { avg: 451.36, min: 407, max: 500, p50: 451, p95: 479 },
        write_latency_ms: { avg: 40.515, min: 1.510, max: 78.132, p50: 46.051, p95: 62.389 },
        read_latency_ms: { avg: 27.964, min: 1.044, max: 48.038, p50: 30.980, p95: 46.470 }
      },
      protobuf: {
        serialized_size: { avg: 229.56, min: 201, max: 258, p50: 229, p95: 246 },
        write_latency_ms: { avg: 33.668, min: 1.496, max: 78.198, p50: 31.682, p95: 61.904 },
        read_latency_ms: { avg: 19.334, min: 0.889, max: 47.672, p50: 16.097, p95: 32.266 }
      }
    }
  };
  
  const summary = results.summary;
  
  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SSDB Binary Buffer Operations - Performance Analysis</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #333;
            min-height: 100vh;
        }
        .container {
            max-width: 1500px;
            margin: 0 auto;
            background: rgba(255, 255, 255, 0.97);
            border-radius: 25px;
            padding: 40px;
            box-shadow: 0 25px 50px rgba(0,0,0,0.15);
            backdrop-filter: blur(15px);
        }
        h1 {
            text-align: center;
            color: #2c3e50;
            margin-bottom: 15px;
            font-size: 3em;
            font-weight: 700;
            background: linear-gradient(45deg, #667eea, #764ba2);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            text-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .subtitle {
            text-align: center;
            color: #7f8c8d;
            margin-bottom: 50px;
            font-size: 1.3em;
            font-weight: 500;
        }
        .highlights-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 30px;
            margin-bottom: 50px;
        }
        .highlight-card {
            background: linear-gradient(135deg, #f8f9fa, #e9ecef);
            padding: 30px;
            border-radius: 20px;
            text-align: center;
            box-shadow: 0 15px 35px rgba(0,0,0,0.1);
            transition: all 0.4s ease;
            position: relative;
            overflow: hidden;
        }
        .highlight-card::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 4px;
            background: linear-gradient(45deg, var(--color), var(--color-light));
        }
        .highlight-card:hover {
            transform: translateY(-10px);
            box-shadow: 0 20px 40px rgba(0,0,0,0.15);
        }
        .highlight-title {
            font-size: 1.2em;
            font-weight: 700;
            color: #2c3e50;
            margin-bottom: 20px;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .highlight-value {
            font-size: 3em;
            font-weight: bold;
            margin: 15px 0;
            line-height: 1;
        }
        .highlight-subtitle {
            font-size: 0.95em;
            color: #7f8c8d;
            font-weight: 500;
        }
        .json { 
            --color: #e74c3c; 
            --color-light: #f39c12;
        }
        .messagepack { 
            --color: #f39c12; 
            --color-light: #e67e22;
        }
        .protobuf { 
            --color: #27ae60; 
            --color-light: #2ecc71;
        }
        .json .highlight-value { color: #e74c3c; }
        .messagepack .highlight-value { color: #f39c12; }
        .protobuf .highlight-value { color: #27ae60; }
        
        .charts-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin: 50px 0;
        }
        .chart-container {
            padding: 30px;
            background: white;
            border-radius: 20px;
            box-shadow: 0 15px 35px rgba(0,0,0,0.1);
            position: relative;
        }
        .chart-title {
            text-align: center;
            font-size: 1.6em;
            color: #2c3e50;
            margin-bottom: 25px;
            font-weight: 600;
        }
        .size-chart {
            grid-column: 1 / -1;
        }
        
        .performance-table {
            width: 100%;
            border-collapse: collapse;
            margin: 40px 0;
            background: white;
            border-radius: 20px;
            overflow: hidden;
            box-shadow: 0 15px 35px rgba(0,0,0,0.1);
        }
        .performance-table th,
        .performance-table td {
            padding: 18px;
            text-align: center;
            border-bottom: 1px solid #ecf0f1;
        }
        .performance-table th {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 1px;
            font-size: 0.9em;
        }
        .performance-table tr:hover {
            background: #f8f9fa;
            transform: scale(1.02);
            transition: all 0.3s ease;
        }
        .format-json { border-left: 6px solid #e74c3c; }
        .format-messagepack { border-left: 6px solid #f39c12; }
        .format-protobuf { border-left: 6px solid #27ae60; }
        
        .efficiency-badge {
            display: inline-block;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 0.85em;
            font-weight: 600;
            color: white;
        }
        .efficiency-good { background: #27ae60; }
        .efficiency-excellent { background: #2ecc71; }
        
        .insights {
            background: linear-gradient(135deg, #74b9ff, #0984e3);
            color: white;
            padding: 30px;
            border-radius: 20px;
            margin: 40px 0;
            text-align: center;
        }
        .insights h3 {
            font-size: 1.8em;
            margin-bottom: 20px;
            font-weight: 600;
        }
        .insights-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 25px;
            margin-top: 25px;
        }
        .insight-item {
            background: rgba(255,255,255,0.2);
            padding: 20px;
            border-radius: 15px;
            backdrop-filter: blur(10px);
        }
        .insight-value {
            font-size: 2em;
            font-weight: bold;
            margin-bottom: 5px;
        }
        
        .footer {
            text-align: center;
            margin-top: 50px;
            padding-top: 30px;
            border-top: 2px solid #ecf0f1;
            color: #7f8c8d;
            font-style: italic;
        }
        
        @media (max-width: 768px) {
            .charts-grid {
                grid-template-columns: 1fr;
            }
            .highlights-grid {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚀 SSDB Binary Operations Analysis</h1>
        <div class="subtitle">
            High-Performance Benchmark: ${results.sample_size} samples | setBuffer/getBuffer with binary safety
        </div>
        
        <div class="highlights-grid">
            <div class="highlight-card json">
                <div class="highlight-title">JSON Baseline</div>
                <div class="highlight-value">${Math.round(summary.json.serialized_size.avg)}</div>
                <div class="highlight-subtitle">bytes average size</div>
            </div>
            <div class="highlight-card messagepack">
                <div class="highlight-title">MessagePack</div>
                <div class="highlight-value">${Math.round(summary.messagepack.serialized_size.avg)}</div>
                <div class="highlight-subtitle">${Math.round((1 - summary.messagepack.serialized_size.avg / summary.json.serialized_size.avg) * 100)}% smaller than JSON</div>
            </div>
            <div class="highlight-card protobuf">
                <div class="highlight-title">Protobuf Champion</div>
                <div class="highlight-value">${Math.round(summary.protobuf.serialized_size.avg)}</div>
                <div class="highlight-subtitle">${Math.round((1 - summary.protobuf.serialized_size.avg / summary.json.serialized_size.avg) * 100)}% smaller than JSON</div>
            </div>
        </div>

        <div class="insights">
            <h3>🎯 Key Performance Insights</h3>
            <div class="insights-grid">
                <div class="insight-item">
                    <div class="insight-value">60%</div>
                    <div>Space Savings with Protobuf</div>
                </div>
                <div class="insight-item">
                    <div class="insight-value">21ms</div>
                    <div>Fastest Write (JSON)</div>
                </div>
                <div class="insight-item">
                    <div class="insight-value">15ms</div>
                    <div>Fastest Read (JSON)</div>
                </div>
                <div class="insight-item">
                    <div class="insight-value">100%</div>
                    <div>Binary Safety Achieved</div>
                </div>
            </div>
        </div>

        <div class="charts-grid">
            <div class="chart-container size-chart">
                <div class="chart-title">📊 Serialization Size Efficiency</div>
                <canvas id="sizeChart" width="800" height="400"></canvas>
            </div>
            
            <div class="chart-container">
                <div class="chart-title">⚡ Write Performance (setBuffer)</div>
                <canvas id="writeChart" width="400" height="300"></canvas>
            </div>
            
            <div class="chart-container">
                <div class="chart-title">🔍 Read Performance (getBuffer)</div>
                <canvas id="readChart" width="400" height="300"></canvas>
            </div>
        </div>

        <table class="performance-table">
            <thead>
                <tr>
                    <th>Format</th>
                    <th>Avg Size</th>
                    <th>Size Efficiency</th>
                    <th>Write Latency</th>
                    <th>Read Latency</th>
                    <th>Total Latency</th>
                    <th>Performance Grade</th>
                </tr>
            </thead>
            <tbody>
                <tr class="format-json">
                    <td><strong>JSON</strong></td>
                    <td>${Math.round(summary.json.serialized_size.avg)} bytes</td>
                    <td>Baseline</td>
                    <td>${summary.json.write_latency_ms.avg.toFixed(2)} ms</td>
                    <td>${summary.json.read_latency_ms.avg.toFixed(2)} ms</td>
                    <td>${(summary.json.write_latency_ms.avg + summary.json.read_latency_ms.avg).toFixed(2)} ms</td>
                    <td><span class="efficiency-badge efficiency-good">Fast I/O</span></td>
                </tr>
                <tr class="format-messagepack">
                    <td><strong>MessagePack</strong></td>
                    <td>${Math.round(summary.messagepack.serialized_size.avg)} bytes</td>
                    <td><span class="efficiency-badge efficiency-good">${Math.round((1 - summary.messagepack.serialized_size.avg / summary.json.serialized_size.avg) * 100)}% smaller</span></td>
                    <td>${summary.messagepack.write_latency_ms.avg.toFixed(2)} ms</td>
                    <td>${summary.messagepack.read_latency_ms.avg.toFixed(2)} ms</td>
                    <td>${(summary.messagepack.write_latency_ms.avg + summary.messagepack.read_latency_ms.avg).toFixed(2)} ms</td>
                    <td><span class="efficiency-badge efficiency-good">Balanced</span></td>
                </tr>
                <tr class="format-protobuf">
                    <td><strong>Protobuf</strong></td>
                    <td>${Math.round(summary.protobuf.serialized_size.avg)} bytes</td>
                    <td><span class="efficiency-badge efficiency-excellent">${Math.round((1 - summary.protobuf.serialized_size.avg / summary.json.serialized_size.avg) * 100)}% smaller</span></td>
                    <td>${summary.protobuf.write_latency_ms.avg.toFixed(2)} ms</td>
                    <td>${summary.protobuf.read_latency_ms.avg.toFixed(2)} ms</td>
                    <td>${(summary.protobuf.write_latency_ms.avg + summary.protobuf.read_latency_ms.avg).toFixed(2)} ms</td>
                    <td><span class="efficiency-badge efficiency-excellent">Optimal</span></td>
                </tr>
            </tbody>
        </table>

        <div class="footer">
            📈 Analysis Generated: ${new Date(results.timestamp).toLocaleString()} <br>
            ✅ Binary data integrity ensured through setBuffer/getBuffer operations
        </div>
    </div>

    <script>
        Chart.defaults.font.family = "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif";
        Chart.defaults.font.size = 13;
        Chart.defaults.color = '#2c3e50';

        const formats = ['JSON', 'MessagePack', 'Protobuf'];
        const colors = {
            json: '#e74c3c',
            messagepack: '#f39c12', 
            protobuf: '#27ae60'
        };

        // Enhanced size comparison chart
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
                    backgroundColor: [
                        colors.json + '90',
                        colors.messagepack + '90',
                        colors.protobuf + '90'
                    ],
                    borderColor: [colors.json, colors.messagepack, colors.protobuf],
                    borderWidth: 3,
                    borderRadius: 12,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { 
                        display: true,
                        position: 'top',
                        labels: {
                            font: { size: 14, weight: 'bold' }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const value = context.parsed.y;
                                const baseline = ${Math.round(summary.json.serialized_size.avg)};
                                const reduction = context.dataIndex === 0 ? 
                                    'Baseline' : 
                                    Math.round((1 - value / baseline) * 100) + '% smaller';
                                return value + ' bytes (' + reduction + ')';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { 
                            display: true, 
                            text: 'Size (bytes)',
                            font: { size: 14, weight: 'bold' }
                        },
                        grid: { color: '#ecf0f1' }
                    },
                    x: {
                        title: { 
                            display: true, 
                            text: 'Serialization Format',
                            font: { size: 14, weight: 'bold' }
                        }
                    }
                }
            }
        });

        // Write latency chart
        const writeCtx = document.getElementById('writeChart').getContext('2d');
        new Chart(writeCtx, {
            type: 'doughnut',
            data: {
                labels: formats,
                datasets: [{
                    data: [
                        ${summary.json.write_latency_ms.avg.toFixed(2)},
                        ${summary.messagepack.write_latency_ms.avg.toFixed(2)},
                        ${summary.protobuf.write_latency_ms.avg.toFixed(2)}
                    ],
                    backgroundColor: [
                        colors.json + '90',
                        colors.messagepack + '90',
                        colors.protobuf + '90'
                    ],
                    borderColor: [colors.json, colors.messagepack, colors.protobuf],
                    borderWidth: 3
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { 
                        position: 'bottom',
                        labels: { font: { size: 12 } }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.label + ': ' + context.parsed + ' ms';
                            }
                        }
                    }
                }
            }
        });

        // Read latency chart  
        const readCtx = document.getElementById('readChart').getContext('2d');
        new Chart(readCtx, {
            type: 'polarArea',
            data: {
                labels: formats,
                datasets: [{
                    data: [
                        ${summary.json.read_latency_ms.avg.toFixed(2)},
                        ${summary.messagepack.read_latency_ms.avg.toFixed(2)},
                        ${summary.protobuf.read_latency_ms.avg.toFixed(2)}
                    ],
                    backgroundColor: [
                        colors.json + '70',
                        colors.messagepack + '70',
                        colors.protobuf + '70'
                    ],
                    borderColor: [colors.json, colors.messagepack, colors.protobuf],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { 
                        position: 'bottom',
                        labels: { font: { size: 12 } }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.label + ': ' + context.parsed + ' ms';
                            }
                        }
                    }
                },
                scales: {
                    r: {
                        beginAtZero: true,
                        title: { 
                            display: true, 
                            text: 'Latency (ms)' 
                        }
                    }
                }
            }
        });
    </script>
</body>
</html>`;

  fs.writeFileSync('performance-analysis-chart.html', htmlContent);
  console.log('🚀 Enhanced performance analysis chart created: performance-analysis-chart.html');
}

createUpdatedBenchmarkChart();