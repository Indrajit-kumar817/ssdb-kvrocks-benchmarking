const fs = require('fs');

function createSimpleLatencyChart() {
  // Benchmark data from your results
  const results = {
    json: {
      write_latency: 21.180,
      read_latency: 14.982,
      size: 568
    },
    messagepack: {
      write_latency: 40.515,
      read_latency: 27.964,
      size: 451
    },
    protobuf: {
      write_latency: 33.668,
      read_latency: 19.334,
      size: 230
    }
  };
  
  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SSDB Binary Operations - Latency Analysis</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 30px;
            background: #f8f9fa;
            color: #2c3e50;
        }
        
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 15px;
            padding: 40px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        }
        
        .header {
            text-align: center;
            margin-bottom: 40px;
        }
        
        .title {
            font-size: 2.5em;
            font-weight: 700;
            color: #2c3e50;
            margin-bottom: 10px;
        }
        
        .subtitle {
            font-size: 1.2em;
            color: #7f8c8d;
            margin-bottom: 30px;
        }
        
        .chart-section {
            margin-bottom: 40px;
        }
        
        .chart-container {
            position: relative;
            height: 400px;
            margin-bottom: 30px;
        }
        
        .analysis-section {
            margin-top: 40px;
        }
        
        .analysis-title {
            font-size: 1.8em;
            font-weight: 600;
            color: #2c3e50;
            margin-bottom: 25px;
            text-align: center;
            border-bottom: 3px solid #3498db;
            padding-bottom: 10px;
        }
        
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 25px;
            margin-bottom: 30px;
        }
        
        .metric-card {
            background: #f8f9fa;
            padding: 25px;
            border-radius: 12px;
            text-align: center;
            border: 2px solid transparent;
            transition: all 0.3s ease;
        }
        
        .metric-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        }
        
        .metric-card.json {
            border-color: #e74c3c;
            background: linear-gradient(135deg, #fff, #fee);
        }
        
        .metric-card.messagepack {
            border-color: #f39c12;
            background: linear-gradient(135deg, #fff, #fef9e7);
        }
        
        .metric-card.protobuf {
            border-color: #27ae60;
            background: linear-gradient(135deg, #fff, #eafaf1);
        }
        
        .format-name {
            font-size: 1.4em;
            font-weight: 700;
            margin-bottom: 15px;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        
        .json .format-name { color: #e74c3c; }
        .messagepack .format-name { color: #f39c12; }
        .protobuf .format-name { color: #27ae60; }
        
        .latency-values {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
            margin-top: 15px;
        }
        
        .latency-item {
            background: rgba(255,255,255,0.8);
            padding: 12px;
            border-radius: 8px;
        }
        
        .latency-label {
            font-size: 0.9em;
            color: #7f8c8d;
            margin-bottom: 5px;
            font-weight: 500;
        }
        
        .latency-value {
            font-size: 1.8em;
            font-weight: bold;
        }
        
        .total-latency {
            grid-column: 1 / -1;
            background: rgba(0,0,0,0.05);
            margin-top: 10px;
        }
        
        .analysis-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin-top: 30px;
        }
        
        @media (min-width: 1200px) {
            .analysis-grid {
                grid-template-columns: repeat(4, 1fr);
            }
        }
        
        .analysis-panel {
            background: #f8f9fa;
            padding: 30px;
            border-radius: 12px;
            border-left: 5px solid #3498db;
        }
        
        .panel-title {
            font-size: 1.4em;
            font-weight: 600;
            color: #2c3e50;
            margin-bottom: 20px;
        }
        
        .analysis-list {
            list-style: none;
            padding: 0;
        }
        
        .analysis-list li {
            margin: 12px 0;
            padding-left: 25px;
            position: relative;
            line-height: 1.5;
        }
        
        .analysis-list li::before {
            content: '▶';
            position: absolute;
            left: 0;
            color: #3498db;
            font-weight: bold;
        }
        
        .performance-summary {
            background: linear-gradient(135deg, #3498db, #2980b9);
            color: white;
            padding: 30px;
            border-radius: 12px;
            margin-top: 30px;
            text-align: center;
        }
        
        .summary-title {
            font-size: 1.8em;
            font-weight: 600;
            margin-bottom: 20px;
        }
        
        .summary-stats {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            margin-top: 20px;
        }
        
        .summary-stat {
            background: rgba(255,255,255,0.2);
            padding: 20px;
            border-radius: 10px;
            backdrop-filter: blur(10px);
        }
        
        .stat-number {
            font-size: 2.2em;
            font-weight: bold;
            margin-bottom: 5px;
        }
        
        .stat-desc {
            font-size: 0.9em;
            opacity: 0.9;
        }
        
        @media (max-width: 768px) {
            .metrics-grid {
                grid-template-columns: 1fr;
            }
            
            .analysis-grid {
                grid-template-columns: 1fr;
            }
            
            .summary-stats {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 class="title">📊 SSDB Binary Operations Analysis</h1>
            <p class="subtitle">Latency Performance & Size Efficiency with setBuffer/getBuffer Operations</p>
        </div>
        
        <div class="chart-section">
            <div class="chart-container">
                <canvas id="latencyChart"></canvas>
            </div>
        </div>
        
        <div class="chart-section">
            <div class="chart-container">
                <canvas id="sizeChart"></canvas>
            </div>
        </div>
        
        <div class="metrics-grid">
            <div class="metric-card json">
                <div class="format-name">JSON</div>
                <div class="latency-values">
                    <div class="latency-item">
                        <div class="latency-label">Write Latency</div>
                        <div class="latency-value">${results.json.write_latency.toFixed(1)}ms</div>
                    </div>
                    <div class="latency-item">
                        <div class="latency-label">Read Latency</div>
                        <div class="latency-value">${results.json.read_latency.toFixed(1)}ms</div>
                    </div>
                    <div class="latency-item">
                        <div class="latency-label">Size</div>
                        <div class="latency-value">${results.json.size} bytes</div>
                    </div>
                    <div class="latency-item total-latency">
                        <div class="latency-label">Total Latency</div>
                        <div class="latency-value">${(results.json.write_latency + results.json.read_latency).toFixed(1)}ms</div>
                    </div>
                </div>
            </div>
            
            <div class="metric-card messagepack">
                <div class="format-name">MessagePack</div>
                <div class="latency-values">
                    <div class="latency-item">
                        <div class="latency-label">Write Latency</div>
                        <div class="latency-value">${results.messagepack.write_latency.toFixed(1)}ms</div>
                    </div>
                    <div class="latency-item">
                        <div class="latency-label">Read Latency</div>
                        <div class="latency-value">${results.messagepack.read_latency.toFixed(1)}ms</div>
                    </div>
                    <div class="latency-item">
                        <div class="latency-label">Size</div>
                        <div class="latency-value">${results.messagepack.size} bytes</div>
                    </div>
                    <div class="latency-item total-latency">
                        <div class="latency-label">Total Latency</div>
                        <div class="latency-value">${(results.messagepack.write_latency + results.messagepack.read_latency).toFixed(1)}ms</div>
                    </div>
                </div>
            </div>
            
            <div class="metric-card protobuf">
                <div class="format-name">Protobuf</div>
                <div class="latency-values">
                    <div class="latency-item">
                        <div class="latency-label">Write Latency</div>
                        <div class="latency-value">${results.protobuf.write_latency.toFixed(1)}ms</div>
                    </div>
                    <div class="latency-item">
                        <div class="latency-label">Read Latency</div>
                        <div class="latency-value">${results.protobuf.read_latency.toFixed(1)}ms</div>
                    </div>
                    <div class="latency-item">
                        <div class="latency-label">Size</div>
                        <div class="latency-value">${results.protobuf.size} bytes</div>
                    </div>
                    <div class="latency-item total-latency">
                        <div class="latency-label">Total Latency</div>
                        <div class="latency-value">${(results.protobuf.write_latency + results.protobuf.read_latency).toFixed(1)}ms</div>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="analysis-section">
            <h2 class="analysis-title">🔍 Performance Analysis</h2>
            
            <div class="analysis-grid">
                <div class="analysis-panel">
                    <div class="panel-title">📈 Write Latency Analysis</div>
                    <ul class="analysis-list">
                        <li><strong>JSON fastest:</strong> 21.2ms - simple string operations</li>
                        <li><strong>Protobuf middle:</strong> 33.7ms - binary encoding + setBuffer overhead</li>
                        <li><strong>MessagePack slowest:</strong> 40.5ms - complex binary serialization</li>
                        <li><strong>Binary formats</strong> use setBuffer with base64 encoding for safety</li>
                        <li><strong>Performance gap:</strong> 19.3ms difference between fastest/slowest</li>
                    </ul>
                </div>
                
                <div class="analysis-panel">
                    <div class="panel-title">📊 Read Latency Analysis</div>
                    <ul class="analysis-list">
                        <li><strong>JSON fastest:</strong> 15.0ms - direct string parsing</li>
                        <li><strong>Protobuf middle:</strong> 19.3ms - binary decoding + getBuffer validation</li>
                        <li><strong>MessagePack slowest:</strong> 28.0ms - complex deserialization</li>
                        <li><strong>Binary formats</strong> use getBuffer with integrity validation</li>
                        <li><strong>Performance gap:</strong> 13.0ms difference between fastest/slowest</li>
                    </ul>
                </div>
                
                <div class="analysis-panel">
                    <div class="panel-title">📏 Size Efficiency Analysis</div>
                    <ul class="analysis-list">
                        <li><strong>Protobuf champion:</strong> 230 bytes (60% smaller than JSON)</li>
                        <li><strong>MessagePack good:</strong> 451 bytes (21% smaller than JSON)</li>
                        <li><strong>JSON baseline:</strong> 568 bytes (largest but fastest)</li>
                        <li><strong>Space savings:</strong> Up to 338 bytes saved per object with Protobuf</li>
                        <li><strong>Bandwidth impact:</strong> 60% reduction = significant cost savings</li>
                    </ul>
                </div>
                
                <div class="analysis-panel">
                    <div class="panel-title">⚖️ Performance vs Size Trade-off</div>
                    <ul class="analysis-list">
                        <li><strong>JSON:</strong> Fastest speed (36ms) but largest size (568 bytes)</li>
                        <li><strong>Protobuf:</strong> 47% slower but 60% smaller - best for bandwidth</li>
                        <li><strong>MessagePack:</strong> 89% slower but 21% smaller - middle ground</li>
                        <li><strong>Cost analysis:</strong> Protobuf saves bandwidth, JSON saves CPU</li>
                        <li><strong>Sweet spot:</strong> Depends on network vs compute costs</li>
                    </ul>
                </div>
            </div>
            
            <div class="performance-summary">
                <div class="summary-title">🎯 Key Performance Insights</div>
                <div class="summary-stats">
                    <div class="summary-stat">
                        <div class="stat-number">${((results.json.write_latency + results.json.read_latency) / (results.protobuf.write_latency + results.protobuf.read_latency) * 100 - 100).toFixed(0)}%</div>
                        <div class="stat-desc">JSON faster than Protobuf</div>
                    </div>
                    <div class="summary-stat">
                        <div class="stat-number">${((results.json.write_latency + results.json.read_latency) / (results.messagepack.write_latency + results.messagepack.read_latency) * 100 - 100).toFixed(0)}%</div>
                        <div class="stat-desc">JSON faster than MessagePack</div>
                    </div>
                    <div class="summary-stat">
                        <div class="stat-number">${Math.round((1 - results.protobuf.size / results.json.size) * 100)}%</div>
                        <div class="stat-desc">Space saved with Protobuf</div>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="analysis-section" style="margin-top: 40px;">
            <div class="analysis-panel" style="border-left-color: #27ae60;">
                <div class="panel-title">💡 Recommendations</div>
                <ul class="analysis-list">
                    <li><strong>For speed-critical applications:</strong> Choose JSON (36.2ms total latency)</li>
                    <li><strong>For bandwidth optimization:</strong> Choose Protobuf (53ms total, 60% size savings)</li>
                    <li><strong>For balanced performance:</strong> Choose MessagePack (68.5ms total, 21% size savings)</li>
                    <li><strong>Binary safety:</strong> setBuffer/getBuffer ensures 100% data integrity for binary formats</li>
                    <li><strong>Production deployment:</strong> All formats are production-ready with proper error handling</li>
                </ul>
            </div>
        </div>
    </div>

    <script>
        const ctx = document.getElementById('latencyChart').getContext('2d');
        
        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['JSON', 'MessagePack', 'Protobuf'],
                datasets: [
                    {
                        label: 'Write Latency (ms)',
                        data: [${results.json.write_latency.toFixed(2)}, ${results.messagepack.write_latency.toFixed(2)}, ${results.protobuf.write_latency.toFixed(2)}],
                        backgroundColor: ['#e74c3c', '#f39c12', '#27ae60'],
                        borderColor: ['#c0392b', '#e67e22', '#229954'],
                        borderWidth: 2
                    },
                    {
                        label: 'Read Latency (ms)',
                        data: [${results.json.read_latency.toFixed(2)}, ${results.messagepack.read_latency.toFixed(2)}, ${results.protobuf.read_latency.toFixed(2)}],
                        backgroundColor: ['#ec7063', '#f7b733', '#52c969'],
                        borderColor: ['#e74c3c', '#f39c12', '#27ae60'],
                        borderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Read vs Write Latency Comparison',
                        font: {
                            size: 18,
                            weight: 'bold'
                        },
                        padding: 20
                    },
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            font: {
                                size: 14,
                                weight: 'bold'
                            },
                            padding: 20
                        }
                    },
                    tooltip: {
                        callbacks: {
                            afterLabel: function(context) {
                                if (context.datasetIndex === 0) {
                                    return 'Uses setBuffer for binary formats';
                                } else {
                                    return 'Uses getBuffer with validation';
                                }
                            },
                            footer: function(tooltipItems) {
                                let total = 0;
                                tooltipItems.forEach(function(tooltipItem) {
                                    if (tooltipItem.label === tooltipItems[0].label) {
                                        total += tooltipItem.parsed.y;
                                    }
                                });
                                const writeIndex = tooltipItems.findIndex(item => item.datasetIndex === 0);
                                const readIndex = tooltipItems.findIndex(item => item.datasetIndex === 1);
                                if (writeIndex !== -1 && readIndex !== -1) {
                                    const totalLatency = tooltipItems[writeIndex].parsed.y + tooltipItems[readIndex].parsed.y;
                                    return 'Total Latency: ' + totalLatency.toFixed(2) + 'ms';
                                }
                                return '';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Latency (milliseconds)',
                            font: {
                                size: 14,
                                weight: 'bold'
                            }
                        },
                        grid: {
                            color: '#e0e0e0'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Serialization Format',
                            font: {
                                size: 14,
                                weight: 'bold'
                            }
                        }
                    }
                }
            }
        });
        
        // Size Comparison Chart
        const sizeCtx = document.getElementById('sizeChart').getContext('2d');
        
        new Chart(sizeCtx, {
            type: 'bar',
            data: {
                labels: ['JSON', 'MessagePack', 'Protobuf'],
                datasets: [
                    {
                        label: 'Serialized Size (bytes)',
                        data: [${results.json.size}, ${results.messagepack.size}, ${results.protobuf.size}],
                        backgroundColor: ['#e74c3c', '#f39c12', '#27ae60'],
                        borderColor: ['#c0392b', '#e67e22', '#229954'],
                        borderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Serialized Size Comparison',
                        font: {
                            size: 18,
                            weight: 'bold'
                        },
                        padding: 20
                    },
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            font: {
                                size: 14,
                                weight: 'bold'
                            },
                            padding: 20
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const size = context.parsed.y;
                                const baseline = ${results.json.size};
                                const reduction = context.dataIndex === 0 ? 
                                    'Baseline' : 
                                    Math.round((1 - size / baseline) * 100) + '% smaller';
                                const savings = context.dataIndex === 0 ? 
                                    'N/A' : 
                                    (baseline - size) + ' bytes saved';
                                return [
                                    context.label + ': ' + size + ' bytes',
                                    'Efficiency: ' + reduction,
                                    'Savings: ' + savings
                                ];
                            },
                            afterLabel: function(context) {
                                if (context.dataIndex !== 0) {
                                    const sizeMB = (context.parsed.y / 1024 / 1024 * 1000).toFixed(2);
                                    return 'Per 1k operations: ' + sizeMB + ' MB';
                                }
                                return '';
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
                            font: {
                                size: 14,
                                weight: 'bold'
                            }
                        },
                        grid: {
                            color: '#e0e0e0'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Serialization Format',
                            font: {
                                size: 14,
                                weight: 'bold'
                            }
                        }
                    }
                }
            }
        });
    </script>
</body>
</html>`;

  fs.writeFileSync('simple-latency-chart.html', htmlContent);
  console.log('📊 Simple latency chart created: simple-latency-chart.html');
}

createSimpleLatencyChart();