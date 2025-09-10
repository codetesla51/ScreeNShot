const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { execSync } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:8080', '*'],
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30, // Reduced for mobile device
    message: {
        error: 'Too many screenshot requests, please try again later.'
    }
});
app.use('/api/screenshot', limiter);

// Global browser instance
let browser = null;

// Find Chromium executable in Termux
function findChromiumExecutable() {
    const possiblePaths = [
        '/data/data/com.termux/files/usr/bin/chromium',
        '/data/data/com.termux/files/usr/bin/chromium-browser',
        '/system/bin/chromium',
        'chromium',
        'chromium-browser'
    ];
    
    for (const path of possiblePaths) {
        try {
            execSync(`which ${path}`, { stdio: 'ignore' });
            console.log(`Found Chromium at: ${path}`);
            return path;
        } catch (e) {
            // Continue searching
        }
    }
    
    console.error('Chromium not found. Install with: pkg install chromium');
    return null;
}

// Initialize browser with Termux-specific settings
async function initBrowser() {
    try {
        const chromiumPath = findChromiumExecutable();
        
        if (!chromiumPath) {
            throw new Error('Chromium executable not found');
        }
        
        browser = await puppeteer.launch({
            headless: 'new',
            executablePath: chromiumPath,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--disable-gpu',
                '--disable-background-timer-throttling',
                '--disable-backgrounding-occluded-windows',
                '--disable-renderer-backgrounding',
                '--disable-features=TranslateUI',
                '--disable-ipc-flooding-protection',
                '--memory-pressure-off',
                '--max_old_space_size=512' // Limit memory usage on mobile
            ]
        });
        
        console.log('Browser initialized successfully with Termux Chromium');
        return true;
    } catch (error) {
        console.error('Failed to initialize browser:', error.message);
        return false;
    }
}

// Cleanup function
async function cleanup() {
    if (browser) {
        try {
            await browser.close();
            console.log('Browser closed');
        } catch (error) {
            console.error('Error closing browser:', error);
        }
    }
}

// Handle process termination
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    cleanup();
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
    const browserReady = !!browser && browser.connected;
    
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        browserReady,
        platform: 'Termux/Android',
        memory: process.memoryUsage(),
        nodeVersion: process.version
    });
});

// Main screenshot endpoint
app.post('/api/screenshot', async (req, res) => {
    const startTime = Date.now();
    let page = null;
    
    try {
        const { 
            url, 
            width = 1366, // Reduced default for mobile
            height = 768, 
            fullPage = true, 
            quality = 0.8, // Reduced for better performance
            waitForLoad = true,
            hideScrollbars = true,
            timeout = 20000 // Reduced timeout for mobile
        } = req.body;

        // Validate URL
        if (!url) {
            return res.status(400).json({
                success: false,
                error: 'URL is required'
            });
        }

        // Ensure URL has protocol
        let finalUrl = url;
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            finalUrl = `https://${url}`;
        }

        // Validate URL format
        try {
            new URL(finalUrl);
        } catch (urlError) {
            return res.status(400).json({
                success: false,
                error: 'Invalid URL format'
            });
        }

        // Ensure browser is available
        if (!browser || !browser.connected) {
            console.log('Initializing browser...');
            const success = await initBrowser();
            if (!success) {
                throw new Error('Failed to initialize browser');
            }
        }

        // Create new page
        page = await browser.newPage();
        
        // Set mobile-optimized viewport
        await page.setViewport({ 
            width: Math.min(parseInt(width), 1920), // Cap max width
            height: Math.min(parseInt(height), 1080), // Cap max height
            deviceScaleFactor: 1
        });

        // Set user agent
        await page.setUserAgent('Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36');

        // Hide scrollbars if requested
        if (hideScrollbars) {
            await page.addStyleTag({
                content: `
                    ::-webkit-scrollbar { display: none !important; }
                    * { scrollbar-width: none !important; }
                    body { overflow-x: hidden !important; }
                `
            });
        }

        console.log(`Navigating to: ${finalUrl}`);
        
        // Navigate to URL with timeout
        await page.goto(finalUrl, {
            waitUntil: waitForLoad ? 'domcontentloaded' : 'load', // Changed for better mobile performance
            timeout: timeout
        });

        // Reduced wait time for mobile
        if (waitForLoad) {
            await page.waitForTimeout(1500);
        }

        // Take screenshot with mobile-optimized settings
        const screenshotOptions = {
            type: 'png',
            fullPage: fullPage,
            encoding: 'base64',
            // Remove quality for PNG (only works with JPEG)
        };

        console.log('Taking screenshot...');
        const screenshot = await page.screenshot(screenshotOptions);
        
        // Get page info
        const pageTitle = await page.title();
        const finalPageUrl = page.url();
        
        // Calculate file size
        const imageSizeBytes = (screenshot.length * 3) / 4;
        const fileSizeFormatted = formatFileSize(imageSizeBytes);

        // Close page
        await page.close();
        page = null;

        // Calculate processing time
        const processingTime = Date.now() - startTime;

        console.log(`Screenshot completed in ${processingTime}ms`);

        res.json({
            success: true,
            imageData: `data:image/png;base64,${screenshot}`,
            metadata: {
                url: finalPageUrl,
                title: pageTitle,
                dimensions: { width: Math.min(parseInt(width), 1920), height: Math.min(parseInt(height), 1080) },
                fileSize: fileSizeFormatted,
                fileSizeBytes: Math.round(imageSizeBytes),
                processingTime: `${processingTime}ms`,
                timestamp: new Date().toISOString(),
                fullPage: fullPage,
                quality: quality,
                platform: 'Termux'
            }
        });

    } catch (error) {
        console.error('Screenshot error:', error);
        
        // Close page if it exists
        if (page) {
            try {
                await page.close();
            } catch (closeError) {
                console.error('Error closing page:', closeError);
            }
        }

        // Determine error type
        let statusCode = 500;
        let errorMessage = 'Internal server error';

        if (error.message.includes('net::ERR_NAME_NOT_RESOLVED')) {
            statusCode = 404;
            errorMessage = 'Website not found or unreachable';
        } else if (error.message.includes('timeout') || error.message.includes('Navigation timeout')) {
            statusCode = 408;
            errorMessage = 'Website took too long to load (mobile timeout)';
        } else if (error.message.includes('net::ERR_CERT_')) {
            statusCode = 400;
            errorMessage = 'SSL certificate error';
        } else if (error.message.includes('chromium') || error.message.includes('browser')) {
            statusCode = 503;
            errorMessage = 'Browser service unavailable. Try: pkg install chromium';
        }

        res.status(statusCode).json({
            success: false,
            error: errorMessage,
            details: process.env.NODE_ENV === 'development' ? error.message : undefined,
            processingTime: `${Date.now() - startTime}ms`,
            platform: 'Termux'
        });
    }
});

// Utility function
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Memory cleanup endpoint for mobile
app.post('/api/cleanup', async (req, res) => {
    try {
        if (browser) {
            await browser.close();
            browser = null;
        }
        
        // Force garbage collection if available
        if (global.gc) {
            global.gc();
        }
        
        res.json({ success: true, message: 'Cleanup completed' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Start server
async function startServer() {
    try {
        console.log('Starting Termux screenshot server...');
        console.log('Platform:', process.platform);
        console.log('Node version:', process.version);
        
        const browserReady = await initBrowser();
        
        if (!browserReady) {
            console.warn('Browser initialization failed. Server will start but screenshots may fail.');
            console.log('Try installing Chromium: pkg install chromium');
        }
        
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Screenshot API server running on port ${PORT}`);
            console.log(`Health check: http://localhost:${PORT}/api/health`);
            console.log(`Screenshot endpoint: http://localhost:${PORT}/api/screenshot`);
            console.log(`Cleanup endpoint: http://localhost:${PORT}/api/cleanup`);
            
            if (browserReady) {
                console.log('✅ Browser ready for screenshots');
            } else {
                console.log('❌ Browser not ready - install chromium');
            }
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();
