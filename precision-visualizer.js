const fs = require('fs');

// Generate precision performance charts
function generatePrecisionCharts(data, filename) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>High-Precision setBuffer vs getBuffer Performance</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        .container {
            background: white;
            border-radius: 15px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            padding: 30px;
            max-width: 1400px;
            margin: 0 auto;
        }
        h1 {
            text-align: center;
            color: #333;
            margin-bottom: 30px;
            font-size: 28px;
        }
        .charts-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 30px;
        }
        .chart-container {
            position: relative;
            height: 400px;
            background: #f8f9fa;
            border-radius: 10px;
            padding: 20px;
        }
        .chart-title {
            text-align: center;
            font-weight: bold;
            color: #333;
            margin-bottom: 15px;
            font-size: 18px;
        }
        .full-width-chart {
            grid-column: 1 / -1;
            height: 500px;
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin: 30px 0;
        }
        .stat-card {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 10px;
            border-left: 4px solid;
        }
        .stat-card.setbuffer { border-left-color: #FF6384; }
        .stat-card.getbuffer { border-left-color: #36A2EB; }
        .stat-title {
            font-weight: bold;
            color: #333;
            font-size: 18px;
            margin-bottom: 15px;
            text-align: center;
        }
        .format-row {
            display: flex;
            justify-content: space-between;
            margin: 8px 0;
            padding: 8px;
            background: white;
            border-radius: 5px;
        }
        .format-name {
            font-weight: bold;
            width: 100px;
        }
        .format-value {
            color: #666;
        }
        .insights {
            background: #e3f2fd;
            border-radius: 10px;
            padding: 25px;
            margin-top: 30px;
        }
        .insights h3 {
            color: #1976d2;
            margin-top: 0;
            text-align: center;
        }
        .insights-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-top: 20px;
        }
        .insight-card {
            background: white;
            padding: 15px;
            border-radius: 8px;
            text-align: center;
        }
        .insight-title {
            font-weight: bold;
            color: #1976d2;
            margin-bottom: 10px;
        }
        .insight-value {
            font-size: 20px;
            font-weight: bold;
            color: #333;
        }
        .methodology {
            background: #fff3e0;
            border-radius: 10px;
            padding: 20px;
            margin-top: 20px;
        }
        .methodology h4 {
            color: #f57c00;
            margin-top: 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🎯 High-Precision setBuffer vs getBuffer Performance Analysis</h1>
        
        <div class="charts-grid">
            <div class="chart-container">
                <div class="chart-title">📤 setBuffer Performance Comparison</div>
                <canvas id="setBufferChart"></canvas>
            </div>
            <div class="chart-container">
                <div class="chart-title">📥 getBuffer Performance Comparison</div>
                <canvas id="getBufferChart"></canvas>
            </div>
        </div>
        
        <div class="chart-container full-width-chart">
            <div class="chart-title">⚡ Performance vs Size Trade-off Analysis</div>
            <canvas id="tradeoffChart"></canvas>
        </div>
        
        <div class="stats-grid">
            <div class="stat-card setbuffer">
                <div class="stat-title">📤 setBuffer Results (1000 ops)</div>
                <div class="format-row">
                    <span class="format-name">JSON:</span>
                    <span class="format-value">${data.setBuffer.json.avgTime}ms avg | ${data.setBuffer.json.p95Time}ms p95</span>
                </div>
                <div class="format-row">
                    <span class="format-name">MessagePack:</span>
                    <span class="format-value">${data.setBuffer.messagepack.avgTime}ms avg | ${data.setBuffer.messagepack.p95Time}ms p95</span>
                </div>
                <div class="format-row">
                    <span class="format-name">Protobuf:</span>
                    <span class="format-value">${data.setBuffer.protobuf.avgTime}ms avg | ${data.setBuffer.protobuf.p95Time}ms p95</span>
                </div>
            </div>
            
            <div class="stat-card getbuffer">
                <div class="stat-title">📥 getBuffer Results (1000 ops)</div>
                <div class="format-row">
                    <span class="format-name">JSON:</span>
                    <span class="format-value">${data.getBuffer.json.avgTime}ms avg | ${data.getBuffer.json.p95Time}ms p95</span>
                </div>
                <div class="format-row">
                    <span class="format-name">MessagePack:</span>
                    <span class="format-value">${data.getBuffer.messagepack.avgTime}ms avg | ${data.getBuffer.messagepack.p95Time}ms p95</span>
                </div>
                <div class="format-row">
                    <span class="format-name">Protobuf:</span>
                    <span class="format-value">${data.getBuffer.protobuf.avgTime}ms avg | ${data.getBuffer.protobuf.p95Time}ms p95</span>
                </div>
            </div>
        </div>
        
        <div class="insights">
            <h3>🔍 High-Precision Performance Insights</h3>
            <div class="insights-grid">
                <div class="insight-card">
                    <div class="insight-title">Fastest setBuffer</div>
                    <div class="insight-value">${data.insights.fastestSet}</div>
                </div>
                <div class="insight-card">
                    <div class="insight-title">Fastest getBuffer</div>
                    <div class="insight-value">${data.insights.fastestGet}</div>
                </div>
                <div class="insight-card">
                    <div class="insight-title">Most Compact</div>
                    <div class="insight-value">Protobuf</div>
                </div>
                <div class="insight-card">
                    <div class="insight-title">Size Advantage</div>
                    <div class="insight-value">${data.insights.protobufAdvantage}%</div>
                </div>
            </div>
        </div>
        
        <div class="methodology">
            <h4>📊 Test Methodology</h4>
            <ul>
                <li><strong>Sample Size:</strong> 1000 operations each for setBuffer and getBuffer</li>
                <li><strong>Timing Precision:</strong> Microsecond accuracy using process.hrtime.bigint()</li>
                <li><strong>Warm-up:</strong> 10 operations before timing to eliminate cold start effects</li>
                <li><strong>Mock Latency:</strong> 0.05-2.0ms variable to simulate realistic storage conditions</li>
                <li><strong>Statistics:</strong> P50, P95, P99 percentiles with standard deviation analysis</li>
            </ul>
        </div>
    </div>

    <script>
        // setBuffer Performance Chart
        const setCtx = document.getElementById('setBufferChart').getContext('2d');
        new Chart(setCtx, {
            type: 'bar',
            data: {
                labels: ['JSON', 'MessagePack', 'Protobuf'],
                datasets: [{
                    label: 'Average Time (ms)',
                    data: [${data.setBuffer.json.avgTime}, ${data.setBuffer.messagepack.avgTime}, ${data.setBuffer.protobuf.avgTime}],
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56'],
                    borderColor: ['#FF6384', '#36A2EB', '#FFCE56'],
                    borderWidth: 2
                }, {
                    label: 'P95 Time (ms)',
                    data: [${data.setBuffer.json.p95Time}, ${data.setBuffer.messagepack.p95Time}, ${data.setBuffer.protobuf.p95Time}],
                    backgroundColor: ['rgba(255,99,132,0.5)', 'rgba(54,162,235,0.5)', 'rgba(255,206,86,0.5)'],
                    borderColor: ['#FF6384', '#36A2EB', '#FFCE56'],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Time (milliseconds)' }
                    }
                },
                plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                        callbacks: {
                            afterLabel: function(context) {
                                if (context.datasetIndex === 0) {
                                    const sizes = [${data.setBuffer.json.avgSize}, ${data.setBuffer.messagepack.avgSize}, ${data.setBuffer.protobuf.avgSize}];
                                    return 'Avg Size: ' + sizes[context.dataIndex] + ' bytes';
                                }
                                return '';
                            }
                        }
                    }
                }
            }
        });

        // getBuffer Performance Chart
        const getCtx = document.getElementById('getBufferChart').getContext('2d');
        new Chart(getCtx, {
            type: 'bar',
            data: {
                labels: ['JSON', 'MessagePack', 'Protobuf'],
                datasets: [{
                    label: 'Average Time (ms)',
                    data: [${data.getBuffer.json.avgTime}, ${data.getBuffer.messagepack.avgTime}, ${data.getBuffer.protobuf.avgTime}],
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56'],
                    borderColor: ['#FF6384', '#36A2EB', '#FFCE56'],
                    borderWidth: 2
                }, {
                    label: 'P95 Time (ms)',
                    data: [${data.getBuffer.json.p95Time}, ${data.getBuffer.messagepack.p95Time}, ${data.getBuffer.protobuf.p95Time}],
                    backgroundColor: ['rgba(255,99,132,0.5)', 'rgba(54,162,235,0.5)', 'rgba(255,206,86,0.5)'],
                    borderColor: ['#FF6384', '#36A2EB', '#FFCE56'],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Time (milliseconds)' }
                    }
                },
                plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                        callbacks: {
                            afterLabel: function(context) {
                                if (context.datasetIndex === 0) {
                                    const sizes = [${data.getBuffer.json.avgSize}, ${data.getBuffer.messagepack.avgSize}, ${data.getBuffer.protobuf.avgSize}];
                                    return 'Avg Size: ' + sizes[context.dataIndex] + ' bytes';
                                }
                                return '';
                            }
                        }
                    }
                }
            }
        });

        // Performance vs Size Trade-off Scatter Chart
        const tradeoffCtx = document.getElementById('tradeoffChart').getContext('2d');
        new Chart(tradeoffCtx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'setBuffer Performance',
                    data: [
                        {x: ${data.setBuffer.json.avgSize}, y: ${data.setBuffer.json.avgTime}, label: 'JSON'},
                        {x: ${data.setBuffer.messagepack.avgSize}, y: ${data.setBuffer.messagepack.avgTime}, label: 'MessagePack'},
                        {x: ${data.setBuffer.protobuf.avgSize}, y: ${data.setBuffer.protobuf.avgTime}, label: 'Protobuf'}
                    ],
                    backgroundColor: '#FF6384',
                    borderColor: '#FF6384',
                    pointRadius: 8
                }, {
                    label: 'getBuffer Performance',
                    data: [
                        {x: ${data.getBuffer.json.avgSize}, y: ${data.getBuffer.json.avgTime}, label: 'JSON'},
                        {x: ${data.getBuffer.messagepack.avgSize}, y: ${data.getBuffer.messagepack.avgTime}, label: 'MessagePack'},
                        {x: ${data.getBuffer.protobuf.avgSize}, y: ${data.getBuffer.protobuf.avgTime}, label: 'Protobuf'}
                    ],
                    backgroundColor: '#36A2EB',
                    borderColor: '#36A2EB',
                    pointRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        title: { display: true, text: 'Serialized Size (bytes)' }
                    },
                    y: {
                        title: { display: true, text: 'Performance Time (ms)' }
                    }
                },
                plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const point = context.raw;
                                return point.label + ': ' + point.x + ' bytes, ' + point.y.toFixed(4) + ' ms';
                            }
                        }
                    }
                }
            }
        });
    </script>
</body>
</html>`;

  fs.writeFileSync(filename, html);
  console.log(`✓ Precision visualization saved to: ${filename}`);
}

async function createPrecisionVisualizations() {
  try {
    // Find the most recent precision results file
    const files = fs.readdirSync('.').filter(f => f.startsWith('precision_results_') && f.endsWith('.json'));
    if (files.length === 0) {
      console.error('❌ No precision results file found. Run precision-benchmark.js first.');
      return;
    }
    
    const latestFile = files.sort().reverse()[0];
    console.log(`📊 Loading precision results from: ${latestFile}`);
    
    const resultsData = JSON.parse(fs.readFileSync(latestFile, 'utf8'));
    const summary = resultsData.summary;
    
    // Prepare data for visualization
    const chartData = {
      setBuffer: {
        json: {
          avgTime: (summary.setBuffer.json.time_us.avg / 1000).toFixed(4),
          p95Time: (summary.setBuffer.json.time_us.p95 / 1000).toFixed(4),
          avgSize: Math.round(summary.setBuffer.json.size_bytes.avg)
        },
        messagepack: {
          avgTime: (summary.setBuffer.messagepack.time_us.avg / 1000).toFixed(4),
          p95Time: (summary.setBuffer.messagepack.time_us.p95 / 1000).toFixed(4),
          avgSize: Math.round(summary.setBuffer.messagepack.size_bytes.avg)
        },
        protobuf: {
          avgTime: (summary.setBuffer.protobuf.time_us.avg / 1000).toFixed(4),
          p95Time: (summary.setBuffer.protobuf.time_us.p95 / 1000).toFixed(4),
          avgSize: Math.round(summary.setBuffer.protobuf.size_bytes.avg)
        }
      },
      getBuffer: {
        json: {
          avgTime: (summary.getBuffer.json.time_us.avg / 1000).toFixed(4),
          p95Time: (summary.getBuffer.json.time_us.p95 / 1000).toFixed(4),
          avgSize: Math.round(summary.getBuffer.json.size_bytes.avg)
        },
        messagepack: {
          avgTime: (summary.getBuffer.messagepack.time_us.avg / 1000).toFixed(4),
          p95Time: (summary.getBuffer.messagepack.time_us.p95 / 1000).toFixed(4),
          avgSize: Math.round(summary.getBuffer.messagepack.size_bytes.avg)
        },
        protobuf: {
          avgTime: (summary.getBuffer.protobuf.time_us.avg / 1000).toFixed(4),
          p95Time: (summary.getBuffer.protobuf.time_us.p95 / 1000).toFixed(4),
          avgSize: Math.round(summary.getBuffer.protobuf.size_bytes.avg)
        }
      }
    };
    
    // Calculate insights
    const setTimes = [
      summary.setBuffer.json.time_us.avg,
      summary.setBuffer.messagepack.time_us.avg,
      summary.setBuffer.protobuf.time_us.avg
    ];
    const getTimes = [
      summary.getBuffer.json.time_us.avg,
      summary.getBuffer.messagepack.time_us.avg,
      summary.getBuffer.protobuf.time_us.avg
    ];
    
    const formats = ['JSON', 'MessagePack', 'Protobuf'];
    const fastestSetIndex = setTimes.indexOf(Math.min(...setTimes));
    const fastestGetIndex = getTimes.indexOf(Math.min(...getTimes));
    
    const jsonSize = summary.setBuffer.json.size_bytes.avg;
    const protobufSize = summary.setBuffer.protobuf.size_bytes.avg;
    
    chartData.insights = {
      fastestSet: formats[fastestSetIndex],
      fastestGet: formats[fastestGetIndex],
      protobufAdvantage: ((jsonSize / protobufSize - 1) * 100).toFixed(1)
    };
    
    // Generate visualization
    generatePrecisionCharts(chartData, 'precision-performance-charts.html');
    
    console.log('\n🎨 Precision visualization created:');
    console.log('  📊 precision-performance-charts.html - Interactive charts with setBuffer vs getBuffer analysis');
    console.log('\n💡 Open the HTML file in your browser to view the detailed performance analysis!');
    
  } catch (error) {
    console.error('❌ Error creating precision visualizations:', error.message);
  }
}

// Run visualization
if (require.main === module) {
  createPrecisionVisualizations();
}

module.exports = { createPrecisionVisualizations };