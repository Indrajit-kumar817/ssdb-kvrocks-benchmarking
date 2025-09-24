const fs = require('fs');
const path = require('path');

// Simple HTML/CSS/JS chart generator
function generatePieChart(data, title, filename) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        .container {
            background: white;
            border-radius: 15px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            padding: 30px;
            max-width: 900px;
            width: 100%;
            margin: 20px;
        }
        h1 {
            text-align: center;
            color: #333;
            margin-bottom: 30px;
            font-size: 28px;
        }
        .chart-container {
            position: relative;
            width: 100%;
            max-width: 600px;
            margin: 0 auto 30px;
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-top: 30px;
        }
        .stat-card {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 10px;
            text-align: center;
            border-left: 4px solid;
        }
        .stat-card.json { border-left-color: #FF6384; }
        .stat-card.messagepack { border-left-color: #36A2EB; }
        .stat-card.protobuf { border-left-color: #FFCE56; }
        .stat-title {
            font-weight: bold;
            color: #333;
            font-size: 18px;
            margin-bottom: 10px;
        }
        .stat-value {
            font-size: 24px;
            font-weight: bold;
            margin: 5px 0;
        }
        .stat-subtitle {
            color: #666;
            font-size: 14px;
        }
        .insights {
            background: #e3f2fd;
            border-radius: 10px;
            padding: 20px;
            margin-top: 30px;
        }
        .insights h3 {
            color: #1976d2;
            margin-top: 0;
        }
        .insights ul {
            color: #333;
        }
        .insights li {
            margin: 8px 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>${title}</h1>
        
        <div class="chart-container">
            <canvas id="pieChart"></canvas>
        </div>
        
        <div class="stats-grid">
            <div class="stat-card json">
                <div class="stat-title">JSON</div>
                <div class="stat-value">${data.json.size} bytes</div>
                <div class="stat-subtitle">Total: ${data.json.totalSize} | Write: ${data.json.write}ms | Read: ${data.json.read}ms</div>
            </div>
            <div class="stat-card messagepack">
                <div class="stat-title">MessagePack</div>
                <div class="stat-value">${data.messagepack.size} bytes</div>
                <div class="stat-subtitle">Total: ${data.messagepack.totalSize} | Write: ${data.messagepack.write}ms | Read: ${data.messagepack.read}ms</div>
            </div>
            <div class="stat-card protobuf">
                <div class="stat-title">Protobuf</div>
                <div class="stat-value">${data.protobuf.size} bytes</div>
                <div class="stat-subtitle">Total: ${data.protobuf.totalSize} | Write: ${data.protobuf.write}ms | Read: ${data.protobuf.read}ms</div>
            </div>
        </div>
        
        <div class="insights">
            <h3>🔍 Key Insights</h3>
            <ul>
                <li><strong>Sample Size:</strong> ${data.insights.sample_size} objects</li>
                <li><strong>Total Data Savings:</strong> Protobuf saves ${data.insights.total_savings_protobuf} vs JSON, MessagePack saves ${data.insights.total_savings_messagepack} vs JSON</li>
                <li><strong>Protobuf</strong> is ${data.insights.protobuf_vs_json}% more compact than JSON</li>
                <li><strong>MessagePack</strong> is ${data.insights.messagepack_vs_json}% more compact than JSON</li>
                <li><strong>Protobuf</strong> is ${data.insights.protobuf_vs_messagepack}% more compact than MessagePack</li>
                <li><strong>Best for size:</strong> Protobuf (${data.protobuf.size} bytes avg, ${data.protobuf.totalSize} total)</li>
                <li><strong>Best for read performance:</strong> ${data.insights.best_read_performance}</li>
                <li><strong>Best for write performance:</strong> ${data.insights.best_write_performance}</li>
            </ul>
        </div>
    </div>

    <script>
        const ctx = document.getElementById('pieChart').getContext('2d');
        const pieChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['JSON', 'MessagePack', 'Protobuf'],
                datasets: [{
                    data: [${data.json.size}, ${data.messagepack.size}, ${data.protobuf.size}],
                    backgroundColor: [
                        '#FF6384',
                        '#36A2EB',
                        '#FFCE56'
                    ],
                    borderColor: [
                        '#FF6384',
                        '#36A2EB', 
                        '#FFCE56'
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Average Serialized Size Comparison',
                        font: {
                            size: 18
                        }
                    },
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            font: {
                                size: 14
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return label + ': ' + value + ' bytes (' + percentage + '%)';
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
  console.log(`✓ Visualization saved to: ${filename}`);
}

// Generate bar chart for performance comparison
function generateBarChart(data, title, filename) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        .container {
            background: white;
            border-radius: 15px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            padding: 30px;
            max-width: 1000px;
            width: 100%;
            margin: 20px;
        }
        h1 {
            text-align: center;
            color: #333;
            margin-bottom: 30px;
            font-size: 28px;
        }
        .chart-container {
            position: relative;
            width: 100%;
            margin: 0 auto 30px;
            height: 400px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>${title}</h1>
        <div class="chart-container">
            <canvas id="barChart"></canvas>
        </div>
    </div>

    <script>
        const ctx = document.getElementById('barChart').getContext('2d');
        const barChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['JSON', 'MessagePack', 'Protobuf'],
                datasets: [{
                    label: 'Write Latency (ms)',
                    data: [${data.json.write}, ${data.messagepack.write}, ${data.protobuf.write}],
                    backgroundColor: 'rgba(255, 99, 132, 0.8)',
                    borderColor: 'rgba(255, 99, 132, 1)',
                    borderWidth: 1
                }, {
                    label: 'Read Latency (ms)', 
                    data: [${data.json.read}, ${data.messagepack.read}, ${data.protobuf.read}],
                    backgroundColor: 'rgba(54, 162, 235, 0.8)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Performance Comparison - Write vs Read Latency',
                        font: {
                            size: 18
                        }
                    },
                    legend: {
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Latency (milliseconds)'
                        }
                    }
                }
            }
        });
    </script>
</body>
</html>`;

  fs.writeFileSync(filename, html);
  console.log(`✓ Performance chart saved to: ${filename}`);
}

async function visualizeResults() {
  try {
    // Find the most recent results file (prefer real SSDB results over demo results)
    const ssdbFiles = fs.readdirSync('.').filter(f => f.startsWith('benchmark_results_') && f.endsWith('.json'));
    const demoFiles = fs.readdirSync('.').filter(f => f.startsWith('demo_results_') && f.endsWith('.json'));
    const files = ssdbFiles.length > 0 ? ssdbFiles : demoFiles;
    if (files.length === 0) {
      console.error('❌ No results file found. Run the benchmark first.');
      return;
    }
    
    const latestFile = files.sort().reverse()[0];
    console.log(`📊 Loading results from: ${latestFile}`);
    
    const resultsData = JSON.parse(fs.readFileSync(latestFile, 'utf8'));
    const summary = resultsData.summary;
    
    // Calculate total sizes
    const totalJsonSize = resultsData.raw_data.json.sizes.reduce((a, b) => a + b, 0);
    const totalMessagePackSize = resultsData.raw_data.messagepack.sizes.reduce((a, b) => a + b, 0);
    const totalProtobufSize = resultsData.raw_data.protobuf.sizes.reduce((a, b) => a + b, 0);
    
    // Helper function to format bytes
    const formatBytes = (bytes) => {
      if (bytes < 1024) return bytes + ' bytes';
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    // Prepare data for visualization
    const chartData = {
      json: {
        size: Math.round(summary.json.serialized_size.avg),
        totalSize: formatBytes(totalJsonSize),
        write: summary.json.write_latency_ms.avg.toFixed(3),
        read: summary.json.read_latency_ms.avg.toFixed(3)
      },
      messagepack: {
        size: Math.round(summary.messagepack.serialized_size.avg),
        totalSize: formatBytes(totalMessagePackSize),
        write: summary.messagepack.write_latency_ms.avg.toFixed(3),
        read: summary.messagepack.read_latency_ms.avg.toFixed(3)
      },
      protobuf: {
        size: Math.round(summary.protobuf.serialized_size.avg),
        totalSize: formatBytes(totalProtobufSize),
        write: summary.protobuf.write_latency_ms.avg.toFixed(3),
        read: summary.protobuf.read_latency_ms.avg.toFixed(3)
      }
    };
    
    // Calculate insights
    const jsonSize = summary.json.serialized_size.avg;
    const msgpackSize = summary.messagepack.serialized_size.avg;
    const protobufSize = summary.protobuf.serialized_size.avg;
    
    const jsonRead = summary.json.read_latency_ms.avg;
    const msgpackRead = summary.messagepack.read_latency_ms.avg;
    const protobufRead = summary.protobuf.read_latency_ms.avg;
    
    const jsonWrite = summary.json.write_latency_ms.avg;
    const msgpackWrite = summary.messagepack.write_latency_ms.avg;
    const protobufWrite = summary.protobuf.write_latency_ms.avg;
    
    chartData.insights = {
      sample_size: resultsData.sample_size,
      total_savings_protobuf: formatBytes(totalJsonSize - totalProtobufSize),
      total_savings_messagepack: formatBytes(totalJsonSize - totalMessagePackSize),
      protobuf_vs_json: ((jsonSize / protobufSize - 1) * 100).toFixed(1),
      messagepack_vs_json: ((jsonSize / msgpackSize - 1) * 100).toFixed(1),
      protobuf_vs_messagepack: ((msgpackSize / protobufSize - 1) * 100).toFixed(1),
      best_read_performance: jsonRead < msgpackRead ? (jsonRead < protobufRead ? 'JSON' : 'Protobuf') : (msgpackRead < protobufRead ? 'MessagePack' : 'Protobuf'),
      best_write_performance: jsonWrite < msgpackWrite ? (jsonWrite < protobufWrite ? 'JSON' : 'Protobuf') : (msgpackWrite < protobufWrite ? 'MessagePack' : 'Protobuf')
    };
    
    // Generate visualizations
    generatePieChart(
      chartData, 
      'SSDB Serialization Benchmark - Size Comparison',
      'size-comparison-chart.html'
    );
    
    generateBarChart(
      chartData,
      'SSDB Serialization Benchmark - Performance Comparison', 
      'performance-comparison-chart.html'
    );
    
    console.log('\n🎨 Visualization files created:');
    console.log('  📊 size-comparison-chart.html - Pie chart showing size comparison');
    console.log('  📈 performance-comparison-chart.html - Bar chart showing performance comparison');
    console.log('\n💡 Open these HTML files in your browser to view the interactive charts!');
    
  } catch (error) {
    console.error('❌ Error creating visualizations:', error.message);
  }
}

// Run visualization
if (require.main === module) {
  visualizeResults();
}

module.exports = { visualizeResults };