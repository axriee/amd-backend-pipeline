// Simple test script

async function testSecurity() {
  console.log("=== Testing Security Measures ===");
  const url = 'http://localhost:3000/api/credits'; // A simple GET endpoint

  // 1. Test Helmet (Checking headers)
  console.log("\n1. Testing Helmet (Security Headers)");
  try {
    const res = await fetch(url);
    console.log("Checking for Helmet headers:");
    const headersToCheck = ['x-dns-prefetch-control', 'x-frame-options', 'strict-transport-security', 'x-download-options', 'x-content-type-options', 'x-xss-protection'];
    headersToCheck.forEach(header => {
      console.log(`- ${header}: ${res.headers.get(header) || 'Not found'}`);
    });
    if (res.headers.get('x-frame-options')) {
      console.log("✅ Helmet is active and injecting security headers.");
    }
  } catch (e) {
    console.log("❌ Failed to reach server. Make sure `npm run dev` is running on port 3000.");
  }

  // 2. Test CORS
  console.log("\n2. Testing CORS");
  try {
    const res = await fetch(url, {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://example.com',
        'Access-Control-Request-Method': 'POST'
      }
    });
    console.log(`- Access-Control-Allow-Origin: ${res.headers.get('access-control-allow-origin')}`);
    if (res.headers.get('access-control-allow-origin')) {
      console.log("✅ CORS middleware is active.");
    }
  } catch (e) {
    console.error(e);
  }

  // 3. Test Payload Limit (2mb)
  console.log("\n3. Testing Payload Limits (2MB)");
  try {
    // Create a string that is just over 2MB (2 * 1024 * 1024 bytes)
    const largePayload = "a".repeat(2.5 * 1024 * 1024); 
    
    const res = await fetch('http://localhost:3000/api/generate-captions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ summary: largePayload })
    });

    if (res.status === 413) {
      console.log(`✅ Server successfully rejected the request with status: ${res.status} (Payload Too Large)`);
    } else {
      console.log(`❌ Expected 413, but got ${res.status}`);
    }
  } catch (e) {
    console.error(e);
  }
}

testSecurity();
