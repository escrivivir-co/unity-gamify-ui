#!/usr/bin/env node

/**
 * Unity AlephScript SDK PostInstall Script
 * Copies Unity Angular player app to consumer's public_templates directory
 * Following the pattern established by node-red-alephscript-sdk
 */

const fs = require('fs');
const path = require('path');

function findProjectRoot(startDir = process.cwd()) {
  let currentDir = startDir;
  
  while (currentDir !== path.dirname(currentDir)) {
    const packageJsonPath = path.join(currentDir, 'package.json');
    
    if (fs.existsSync(packageJsonPath)) {
      try {
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
        
        // Check if this looks like a consumer project (has public_templates or is state-machine-mcp-driver)
        const publicTemplatesDir = path.join(currentDir, 'public_templates');
        const srcDir = path.join(currentDir, 'src');
        
        if (fs.existsSync(publicTemplatesDir) || 
            fs.existsSync(srcDir) || 
            packageJson.name === 'state-machine-mcp-driver' ||
            packageJson.name?.includes('mcp-driver')) {
          console.log(`📍 Found consumer project root: ${currentDir}`);
          return currentDir;
        }
      } catch (e) {
        // Continue searching if package.json is malformed
      }
    }
    
    currentDir = path.dirname(currentDir);
  }
  
  // Fallback to start directory if no clear project root found
  console.log(`⚠️ Using fallback project root: ${startDir}`);
  return startDir;
}

function copyDirectory(source, target) {
  if (!fs.existsSync(target)) {
    fs.mkdirSync(target, { recursive: true });
  }

  const items = fs.readdirSync(source);
  
  for (const item of items) {
    const sourcePath = path.join(source, item);
    const targetPath = path.join(target, item);
    
    const stat = fs.statSync(sourcePath);
    
    if (stat.isDirectory()) {
      copyDirectory(sourcePath, targetPath);
    } else {
      fs.copyFileSync(sourcePath, targetPath);
    }
  }
}

function main() {
  console.log('🎮 Unity AlephScript SDK PostInstall Script');
  console.log('=' .repeat(50));
  
  try {
    // 1. Find consumer's project root
    const projectRoot = findProjectRoot();
    console.log(`🎯 Consumer project root: ${projectRoot}`);
    
    // 2. Source: Package's built Angular app
    const sourceWebUIDir = path.join(__dirname, '..', 'packages', 'unity-gamify-ui', 'dist');
    console.log(`📁 Source Unity UI: ${sourceWebUIDir}`);
    
    // 3. Target: Consumer's public_templates/unity-gamify-ui
    const targetDir = path.join(projectRoot, 'public_templates', 'unity-gamify-ui');
    console.log(`🎯 Target directory: ${targetDir}`);
    
    // 4. Check if source exists
    if (!fs.existsSync(sourceWebUIDir)) {
      console.warn(`⚠️ Unity UI source directory not found: ${sourceWebUIDir}`);
      console.warn('📝 Please run "npm run build" first to build the Angular app');
      console.warn('🔧 Attempting to use existing build or create placeholder...');
      
      // Create a basic placeholder structure
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
        
        const placeholderHtml = `<!DOCTYPE html>
<html>
<head>
    <title>Unity Gamify UI - Setup Required</title>
</head>
<body>
    <h1>🎮 Unity Gamify UI</h1>
    <p>Please build the Angular app first:</p>
    <pre>cd packages/unity-gamify-ui && npm run build</pre>
</body>
</html>`;
        
        fs.writeFileSync(path.join(targetDir, 'index.html'), placeholderHtml);
        console.log('📄 Created placeholder HTML file');
      }
      
      return;
    }
    
    // 5. Copy Angular build artifacts
    console.log('🚀 Copying Unity Angular UI...');
    copyDirectory(sourceWebUIDir, targetDir);
    
    console.log('✅ Unity AlephScript SDK installed successfully!');
    console.log('📁 Unity Angular UI copied to: public_templates/unity-gamify-ui');
    console.log('🎯 Now you can use type: "unity-runtime" in MultiUIGameManager');
    
    // 6. Verify installation
    const indexPath = path.join(targetDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      console.log('✅ Installation verified: index.html found');
    } else {
      console.warn('⚠️ Installation may be incomplete: index.html not found');
    }
    
  } catch (error) {
    console.error('❌ PostInstall failed:', error.message);
    console.error('🔍 Full error:', error);
    process.exit(1);
  }
}

// Only run if called directly (not required)
if (require.main === module) {
  main();
}

module.exports = { main, findProjectRoot, copyDirectory };
