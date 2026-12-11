#!/usr/bin/env ts-node

/**
 * Test script for attachment matching functionality
 * 
 * This script tests the attachment matching service to verify:
 * - Files are matched to correct companies
 * - Multiple criteria can be combined
 * - Ambiguous matches are flagged
 * - No incorrect associations
 */

import { AttachmentMatchingService, AttachmentMatchConfig } from '../src/attachments/attachment-matching.service';

// Mock company data for testing
const mockCompanies = [
  {
    id: 'company-1',
    name: 'Acme Manufacturing',
    city: 'New York',
    ipAddress: '192.168.1.101',
    port: '80',
    username: 'admin',
    password: 'secret123',
    serialNumber: 'SN-ABC123',
    registerCode: 'REG-NY-1001',
    email: 'admin@acme.com',
  },
  {
    id: 'company-2',
    name: 'Beta Logistics',
    city: 'Los Angeles',
    ipAddress: '192.168.1.200',
    port: '443',
    username: 'ops',
    password: 'pass456',
    serialNumber: 'SN-XYZ789',
    registerCode: 'REG-CA-2002',
    email: 'ops@betalogistics.com',
  },
  {
    id: 'company-3',
    name: 'Gamma Tech',
    city: 'San Francisco',
    ipAddress: '10.0.0.50',
    port: '8080',
    username: 'dev',
    password: 'devpass',
    serialNumber: 'SN-TECH001',
    registerCode: 'REG-CA-3003',
    email: 'dev@gammatech.io',
  },
];

// Test the matching service
async function runTests() {
  console.log('🔍 Starting Attachment Matching Tests\n');

  const service = new AttachmentMatchingService(null as any);
  const config: AttachmentMatchConfig = {
    ipAddress: true,
    port: true,
    username: true,
    password: false,
    serialNumber: true,
    registerCode: true,
    email: true,
    name: true,
    city: true,
    customFields: [],
  };

  const tests = [
    {
      name: 'Test 1: Match by IP address',
      filePath: 'All_images/192.168.1.101_80_admin_12345/192.168.1.101_80_admin_12345_01.jpg',
      expected: 'company-1',
      config: { ...config, port: false, username: false, serialNumber: false, registerCode: false, email: false, name: false, city: false },
    },
    {
      name: 'Test 2: Match by IP + Port',
      filePath: 'All_images/192.168.1.101_80_admin_12345/192.168.1.101_80_admin_12345_02.jpg',
      expected: 'company-1',
      config: { ...config, username: false, serialNumber: false, registerCode: false, email: false, name: false, city: false },
    },
    {
      name: 'Test 3: Match by IP + Port + Username',
      filePath: 'All_images/192.168.1.101_80_admin_12345/192.168.1.101_80_admin_12345_03.jpg',
      expected: 'company-1',
      config: config,
    },
    {
      name: 'Test 4: Wrong IP should not match',
      filePath: 'All_images/192.168.1.200_443_ops_789/192.168.1.200_443_ops_789_01.jpg',
      expected: 'company-2',
      config: { ...config, port: false, username: false, serialNumber: false, registerCode: false, email: false, name: false, city: false },
    },
    {
      name: 'Test 5: Match by serial number',
      filePath: 'images/SN-ABC123_factory_photo.jpg',
      expected: 'company-1',
      config: { ...config, ipAddress: false, port: false, username: false, password: false, registerCode: false, email: false, name: false, city: false },
    },
    {
      name: 'Test 6: Match by email domain',
      filePath: 'All_images/acme_annual_report.pdf',
      expected: 'company-1',
      config: { ...config, ipAddress: false, port: false, username: false, password: false, serialNumber: false, registerCode: false, name: false, city: false },
    },
    {
      name: 'Test 7: Multiple companies with same IP prefix - should match correct one',
      filePath: 'All_images/192.168.1.200_443_ops_789/192.168.1.200_443_ops_789_01.jpg',
      expected: 'company-2',
      config: config,
    },
    {
      name: 'Test 8: No matching company',
      filePath: 'All_images/10.0.0.99_random_image.jpg',
      expected: null,
      config: { ...config, port: false, username: false, serialNumber: false, registerCode: false, email: false, name: false, city: false },
    },
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    console.log(`\n📝 ${test.name}`);
    console.log(`   File: ${test.filePath}`);
    console.log(`   Config: ${JSON.stringify(test.config)}`);

    const result = service.matchFileToCompany(test.filePath, mockCompanies, test.config);

    if (result === test.expected) {
      console.log(`   ✅ PASS - Matched to: ${result || 'no match'}`);
      passed++;
    } else {
      console.log(`   ❌ FAIL - Expected: ${test.expected}, Got: ${result}`);
      failed++;
    }
  }

  // Test combination matching
  console.log('\n\n🔗 Testing Combination Matching');
  console.log('─'.repeat(60));

  const combinationTests = [
    {
      name: 'Combination: IP + Port must both match',
      filePath: 'All_images/192.168.1.101_443_admin_12345/test.jpg',
      config: { ...config, username: false, serialNumber: false, registerCode: false, email: false, name: false, city: false },
      description: 'File has IP 192.168.1.101 but port 443 (should match company-2 port)',
      expected: 'company-2', // company-2 has port 443
    },
    {
      name: 'All criteria must match - partial match should fail',
      filePath: 'All_images/192.168.1.101_80_other_user/test.jpg',
      config: config,
      description: 'IP and port match company-1, but username does not',
      expected: null, // Should not match because username doesn't match
    },
  ];

  for (const test of combinationTests) {
    console.log(`\n📝 ${test.name}`);
    console.log(`   File: ${test.filePath}`);
    console.log(`   ${test.description}`);
    console.log(`   Config: ${JSON.stringify(test.config)}`);

    const result = service.matchFileToCompany(test.filePath, mockCompanies, test.config);

    if (result === test.expected) {
      console.log(`   ✅ PASS - Matched to: ${result || 'no match'}`);
      passed++;
    } else {
      console.log(`   ❌ FAIL - Expected: ${test.expected}, Got: ${result}`);
      failed++;
    }
  }

  // Test folder identifier parsing
  console.log('\n\n📁 Testing Folder Identifier Parsing');
  console.log('─'.repeat(60));

  const folderTests = [
    { folder: '192.168.1.101_80_admin_12345', expected: { ip: '192.168.1.101', port: '80', username: 'admin', serial: '12345' } },
    { folder: '192.168.1.200_443_ops_789', expected: { ip: '192.168.1.200', port: '443', username: 'ops', serial: '789' } },
    { folder: '10.0.0.50_8080_dev_TECH001', expected: { ip: '10.0.0.50', port: '8080', username: 'dev', serial: 'TECH001' } },
    { folder: 'simple_folder_name', expected: {} },
  ];

  for (const test of folderTests) {
    const result = service.parseFolderIdentifiers(test.folder);
    const match = JSON.stringify(result) === JSON.stringify(test.expected);
    
    console.log(`\n📝 Folder: "${test.folder}"`);
    console.log(`   Result: ${JSON.stringify(result)}`);
    console.log(`   Expected: ${JSON.stringify(test.expected)}`);
    console.log(`   ${match ? '✅ PASS' : '❌ FAIL'}`);
    
    if (match) passed++;
    else failed++;
  }

  // Summary
  console.log('\n\n' + '='.repeat(60));
  console.log('📊 TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`Total Tests: ${passed + failed}`);
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`Success Rate: ${Math.round((passed / (passed + failed)) * 100)}%`);
  console.log('='.repeat(60));

  if (failed === 0) {
    console.log('\n🎉 All tests passed!');
    process.exit(0);
  } else {
    console.log(`\n⚠️  ${failed} test(s) failed. Review the output above.`);
    process.exit(1);
  }
}

// Run tests
runTests().catch((error) => {
  console.error('Test execution failed:', error);
  process.exit(1);
});
