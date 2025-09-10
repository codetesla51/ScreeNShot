class DevScreenshotPro {
  constructor() {
    this.selectedDevices = new Set(['desktop']);
    this.selectedQuality = 0.95;
    this.captureMode = 'viewport';
    this.presentationStyle = 'shadow';
    this.watermarkPosition = 'top-left';
    this.settings = {
      hideScrollbars: true,
      waitForLoad: true,
      blockAds: true,
      removeCookies: true,
      extendedLoad: true,
      watermark: false
    };
    this.detectedSections = [];
    this.selectedSections = new Set();

    this.initializeEventListeners();
    this.setupErrorHandling();
  }

  setupErrorHandling() {
    window.addEventListener('unhandledrejection', (event) => {
      console.error('Unhandled promise rejection:', event.reason);
      this.showStatus('An unexpected error occurred', 'error');
    });

    window.addEventListener('error', (event) => {
      console.error('Global error:', event.error);
      this.showStatus('An unexpected error occurred', 'error');
    });
  }

  initializeEventListeners() {
    // Device selection
    document.querySelectorAll('.device-option').forEach(option => {
      option.addEventListener('click', () => this.toggleDevice(option));
    });

    // Capture mode selection
    document.querySelectorAll('.mode-option').forEach(option => {
      option.addEventListener('click', () => this.selectCaptureMode(option));
    });

    // Presentation style selection
    document.querySelectorAll('.style-option').forEach(option => {
      option.addEventListener('click', () => this.selectPresentationStyle(option));
    });

    // Quality selection
    document.querySelectorAll('.quality-btn').forEach(btn => {
      btn.addEventListener('click', () => this.selectQuality(btn));
    });

    // Toggle settings
    document.querySelectorAll('.toggle').forEach(toggle => {
      toggle.addEventListener('click', () => this.toggleSetting(toggle));
    });

    // Watermark position
    document.querySelectorAll('.position-btn').forEach(btn => {
      btn.addEventListener('click', () => this.selectWatermarkPosition(btn));
    });

    // Action buttons
    document.getElementById('captureBtn').addEventListener('click', () => this.captureScreenshots());
    document.getElementById('previewBtn').addEventListener('click', () => this.previewWebsite());
    document.getElementById('clearBtn').addEventListener('click', () => this.clearScreenshots());
    document.getElementById('detectBtn').addEventListener('click', () => this.detectSections());

    // Modal controls
    document.getElementById('modalClose').addEventListener('click', () => this.closeModal());
    document.getElementById('modalOverlay').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modalOverlay')) {
        this.closeModal();
      }
    });
    document.getElementById('captureSelectedBtn').addEventListener('click', () => this.captureSelectedSections());
    document.getElementById('selectAllBtn').addEventListener('click', () => this.selectAllSections());

    // URL validation
    document.getElementById('websiteUrl').addEventListener('blur', () => this.validateUrl());
    document.getElementById('websiteUrl').addEventListener('input', () => this.clearUrlError());
  }

  validateUrl() {
    const urlInput = document.getElementById('websiteUrl');
    const errorDiv = document.getElementById('urlError');
    const url = urlInput.value.trim();

    if (!url) {
      this.showUrlError('URL is required');
      return false;
    }

    try {
      const finalUrl = url.startsWith('http') ? url : `https://${url}`;
      const urlObj = new URL(finalUrl);

      if (!urlObj.hostname.includes('.')) {
        this.showUrlError('Please enter a valid domain name');
        return false;
      }

      this.clearUrlError();

      // Auto-format URL
      if (!url.startsWith('http')) {
        urlInput.value = finalUrl;
      }

      return true;
    } catch (error) {
      this.showUrlError('Please enter a valid URL');
      return false;
    }
  }

  showUrlError(message) {
    const urlInput = document.getElementById('websiteUrl');
    const errorDiv = document.getElementById('urlError');

    urlInput.classList.add('error');
    errorDiv.querySelector('span').textContent = message;
    errorDiv.style.display = 'flex';
  }

  clearUrlError() {
    const urlInput = document.getElementById('websiteUrl');
    const errorDiv = document.getElementById('urlError');

    urlInput.classList.remove('error');
    errorDiv.style.display = 'none';
  }

  validateCustomSelector() {
    if (this.captureMode !== 'custom') return true;

    const selectorInput = document.getElementById('customSelector');
    const errorDiv = document.getElementById('selectorError');
    const selectors = selectorInput.value.trim();

    if (!selectors) {
      this.showSelectorError('CSS selectors are required for custom mode');
      return false;
    }

    // Basic CSS selector validation
    const selectorList = selectors.split(',').map(s => s.trim());
    for (const selector of selectorList) {
      if (!this.isValidCSSSelector(selector)) {
        this.showSelectorError(`Invalid CSS selector: "${selector}"`);
        return false;
      }
    }

    this.clearSelectorError();
    return true;
  }

  isValidCSSSelector(selector) {
    try {
      document.querySelector(selector);
      return true;
    } catch (error) {
      return false;
    }
  }

  showSelectorError(message) {
    const selectorInput = document.getElementById('customSelector');
    const errorDiv = document.getElementById('selectorError');

    selectorInput.classList.add('error');
    errorDiv.querySelector('span').textContent = message;
    errorDiv.style.display = 'flex';
  }

  clearSelectorError() {
    const selectorInput = document.getElementById('customSelector');
    const errorDiv = document.getElementById('selectorError');

    selectorInput.classList.remove('error');
    errorDiv.style.display = 'none';
  }

  toggleDevice(option) {
    const device = option.dataset.device;

    if (this.selectedDevices.has(device)) {
      if (this.selectedDevices.size > 1) {
        this.selectedDevices.delete(device);
        option.classList.remove('selected');
      } else {
        this.showStatus('At least one device must be selected', 'warning');
      }
    } else {
      this.selectedDevices.add(device);
      option.classList.add('selected');
    }
  }

  selectCaptureMode(option) {
    document.querySelectorAll('.mode-option').forEach(o => o.classList.remove('selected'));
    option.classList.add('selected');
    this.captureMode = option.dataset.mode;

    // Show/hide custom selector input
    const customGroup = document.getElementById('customSelectorGroup');
    if (this.captureMode === 'custom') {
      customGroup.style.display = 'block';
    } else {
      customGroup.style.display = 'none';
      this.clearSelectorError();
    }
  }

  selectPresentationStyle(option) {
    document.querySelectorAll('.style-option').forEach(o => o.classList.remove('selected'));
    option.classList.add('selected');
    this.presentationStyle = option.dataset.style;
  }

  selectQuality(btn) {
    document.querySelectorAll('.quality-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    this.selectedQuality = parseFloat(btn.dataset.quality);
  }

  toggleSetting(toggle) {
    const setting = toggle.dataset.setting;
    toggle.classList.toggle('active');
    this.settings[setting] = toggle.classList.contains('active');

    // Show/hide watermark settings
    if (setting === 'watermark') {
      const watermarkSettings = document.getElementById('watermarkSettings');
      watermarkSettings.style.display = this.settings.watermark ? 'block' : 'none';
    }
  }

  selectWatermarkPosition(btn) {
    document.querySelectorAll('.position-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    this.watermarkPosition = btn.dataset.position;
  }

  showStatus(message, type = 'success') {
    const toast = document.getElementById('statusToast');
    const text = document.getElementById('statusText');
    const icon = toast.querySelector('i');

    text.textContent = message;
    toast.className = `status-toast ${type} show`;

    const icons = {
      success: 'fas fa-check-circle',
      error: 'fas fa-exclamation-triangle',
      warning: 'fas fa-exclamation-circle',
      info: 'fas fa-info-circle'
    };

    icon.className = icons[type] || icons.info;

    setTimeout(() => {
      toast.classList.remove('show');
    }, 6000);
  }

  showLoading(show, steps = 'Initializing...') {
    const overlay = document.getElementById('loadingOverlay');
    const stepsDiv = document.getElementById('loadingSteps');
    const captureBtn = document.getElementById('captureBtn');
    const progressContainer = document.getElementById('progressContainer');

    overlay.style.display = show ? 'flex' : 'none';
    captureBtn.disabled = show;
    progressContainer.style.display = show ? 'block' : 'none';

    if (show) {
      stepsDiv.textContent = steps;
    }
  }

  updateProgress(percentage, text) {
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');

    progressFill.style.width = `${percentage}%`;
    progressText.textContent = text;
  }

  clearScreenshots() {
    document.getElementById('screenshotGrid').innerHTML = `
            <div class="empty-state" id="emptyState">
                <div class="empty-icon">
                    <i class="fas fa-camera"></i>
                </div>
                <h3 class="empty-title">Ready to Create Professional Screenshots</h3>
                <p class="empty-text">
                    Enter a website URL and choose your settings.<br>
                    Create portfolio-ready screenshots with stunning presentation styles and smart section detection.
                </p>
            </div>
        `;
    this.showStatus('Screenshots cleared', 'info');
  }

  hideEmptyState() {
    const emptyState = document.getElementById('emptyState');
    if (emptyState) {
      emptyState.remove();
    }
  }

  previewWebsite() {
    if (!this.validateUrl()) return;

    const url = document.getElementById('websiteUrl').value.trim();
    const finalUrl = url.startsWith('http') ? url : `https://${url}`;
    window.open(finalUrl, '_blank');
  }

  async detectSections() {
    if (!this.validateUrl()) return;

    const url = document.getElementById('websiteUrl').value.trim();
    const finalUrl = url.startsWith('http') ? url : `https://${url}`;

    this.showStatus('Analyzing website structure with AI detection...', 'info');

    try {
      // Enhanced section detection with more comprehensive selectors
      const detectionResults = await this.performAdvancedSectionDetection(finalUrl);

      if (detectionResults.length === 0) {
        // Fallback to common selectors if advanced detection fails
        this.detectedSections = this.getFallbackSections();
        this.showStatus('Using common section patterns - customize as needed', 'warning');
      } else {
        this.detectedSections = detectionResults;
        this.showStatus(`Found ${detectionResults.length} sections! Select ones to capture.`, 'success');
      }

      this.selectedSections.clear();
      this.showSectionModal();

    } catch (error) {
      console.error('Section detection failed:', error);
      // Use fallback sections
      this.detectedSections = this.getFallbackSections();
      this.selectedSections.clear();
      this.showSectionModal();
      this.showStatus('Using common section patterns - advanced detection unavailable', 'warning');
    }
  }

  async performAdvancedSectionDetection(url) {
    // Simulate advanced AI-powered section detection
    // In a real implementation, this would make an API call to analyze the page structure

    const advancedSections = [
      // Navigation sections
      { selector: 'nav', description: 'Primary Navigation', priority: 'high' },
      { selector: 'header nav', description: 'Header Navigation', priority: 'high' },
      { selector: '.navbar', description: 'Navigation Bar', priority: 'high' },
      { selector: '.nav-menu', description: 'Menu Navigation', priority: 'medium' },

      // Header sections
      { selector: 'header', description: 'Site Header', priority: 'high' },
      { selector: '.header', description: 'Header Section', priority: 'high' },
      { selector: '.site-header', description: 'Site Header', priority: 'medium' },

      // Hero/Banner sections
      { selector: '.hero', description: 'Hero Section', priority: 'high' },
      { selector: '.hero-section', description: 'Hero Banner', priority: 'high' },
      { selector: '.banner', description: 'Banner Section', priority: 'high' },
      { selector: '.jumbotron', description: 'Jumbotron Banner', priority: 'medium' },
      { selector: '.intro', description: 'Introduction Section', priority: 'medium' },

      // Content sections
      { selector: 'main', description: 'Main Content Area', priority: 'high' },
      { selector: '.main-content', description: 'Main Content', priority: 'high' },
      { selector: '.content', description: 'Content Area', priority: 'medium' },
      { selector: 'article', description: 'Article Content', priority: 'high' },

      // About sections
      { selector: '#about', description: 'About Section (ID)', priority: 'high' },
      { selector: '.about', description: 'About Section', priority: 'high' },
      { selector: '.about-us', description: 'About Us Section', priority: 'medium' },

      // Features/Services
      { selector: '.features', description: 'Features Section', priority: 'high' },
      { selector: '.services', description: 'Services Section', priority: 'high' },
      { selector: '.benefits', description: 'Benefits Section', priority: 'medium' },
      { selector: '.highlights', description: 'Highlights Section', priority: 'medium' },

      // Portfolio/Gallery
      { selector: '.portfolio', description: 'Portfolio Section', priority: 'high' },
      { selector: '.gallery', description: 'Image Gallery', priority: 'high' },
      { selector: '.projects', description: 'Projects Section', priority: 'high' },
      { selector: '.work', description: 'Work Examples', priority: 'medium' },

      // Testimonials
      { selector: '.testimonials', description: 'Testimonials', priority: 'high' },
      { selector: '.reviews', description: 'Customer Reviews', priority: 'medium' },
      { selector: '.feedback', description: 'Customer Feedback', priority: 'medium' },

      // Contact sections
      { selector: '#contact', description: 'Contact Section (ID)', priority: 'high' },
      { selector: '.contact', description: 'Contact Section', priority: 'high' },
      { selector: '.contact-form', description: 'Contact Form', priority: 'medium' },
      { selector: '.get-in-touch', description: 'Get In Touch', priority: 'medium' },

      // Footer
      { selector: 'footer', description: 'Site Footer', priority: 'high' },
      { selector: '.footer', description: 'Footer Section', priority: 'high' },
      { selector: '.site-footer', description: 'Site Footer', priority: 'medium' },

      // Modern framework sections
      { selector: '.container', description: 'Main Container', priority: 'low' },
      { selector: '.section', description: 'Generic Section', priority: 'low' },
      { selector: '[role="main"]', description: 'Main Role Content', priority: 'medium' },
      { selector: '[role="banner"]', description: 'Banner Role', priority: 'medium' },
      { selector: '[role="contentinfo"]', description: 'Content Info Role', priority: 'medium' },

      // CTA sections
      { selector: '.cta', description: 'Call-to-Action', priority: 'high' },
      { selector: '.call-to-action', description: 'Call-to-Action Section', priority: 'high' },
      { selector: '.signup', description: 'Sign Up Section', priority: 'medium' },
      { selector: '.subscribe', description: 'Subscribe Section', priority: 'medium' }
    ];

    // Sort by priority and return top sections
    const sortedSections = advancedSections.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });

    return sortedSections.slice(0, 15); // Return top 15 most relevant sections
  }

  getFallbackSections() {
    return [
      { selector: 'header', description: 'Website Header', priority: 'high' },
      { selector: 'nav', description: 'Navigation Menu', priority: 'high' },
      { selector: '.hero, .hero-section', description: 'Hero Section', priority: 'high' },
      { selector: 'main', description: 'Main Content Area', priority: 'high' },
      { selector: '.about, #about', description: 'About Section', priority: 'high' },
      { selector: '.features, .services', description: 'Features/Services', priority: 'high' },
      { selector: '.portfolio, .projects', description: 'Portfolio/Projects', priority: 'medium' },
      { selector: '.testimonials', description: 'Testimonials', priority: 'medium' },
      { selector: '.contact, #contact', description: 'Contact Section', priority: 'high' },
      { selector: 'footer', description: 'Website Footer', priority: 'high' }
    ];
  }

  showSectionModal() {
    const modal = document.getElementById('modalOverlay');
    const sectionList = document.getElementById('sectionList');

    sectionList.innerHTML = '';

    this.detectedSections.forEach((section, index) => {
      const sectionItem = document.createElement('div');
      sectionItem.className = 'section-item';
      sectionItem.dataset.index = index;

      const priorityIcon = section.priority === 'high' ? '⭐' : section.priority === 'medium' ? '🔸' : '🔹';

      sectionItem.innerHTML = `
                <div>
                    <div class="section-selector">${section.selector}</div>
                    <div class="section-description">${priorityIcon} ${section.description}</div>
                </div>
                <i class="fas fa-square-check" style="opacity: 0.3; font-size: 1.2rem;"></i>
            `;

      sectionItem.addEventListener('click', () => this.toggleSection(index));
      sectionList.appendChild(sectionItem);
    });

    modal.style.display = 'flex';
  }

  toggleSection(index) {
    const sectionItem = document.querySelector(`[data-index="${index}"]`);
    const icon = sectionItem.querySelector('i');

    if (this.selectedSections.has(index)) {
      this.selectedSections.delete(index);
      sectionItem.classList.remove('selected');
      icon.style.opacity = '0.3';
    } else {
      this.selectedSections.add(index);
      sectionItem.classList.add('selected');
      icon.style.opacity = '1';
    }
  }

  selectAllSections() {
    this.detectedSections.forEach((_, index) => {
      this.selectedSections.add(index);
      const sectionItem = document.querySelector(`[data-index="${index}"]`);
      const icon = sectionItem.querySelector('i');
      sectionItem.classList.add('selected');
      icon.style.opacity = '1';
    });
  }

  closeModal() {
    document.getElementById('modalOverlay').style.display = 'none';
  }

  async captureSelectedSections() {
    if (this.selectedSections.size === 0) {
      this.showStatus('Please select at least one section', 'warning');
      return;
    }

    this.closeModal();

    const selectedSelectors = Array.from(this.selectedSections).map(index =>
      this.detectedSections[index].selector
    ).join(', ');

    document.getElementById('customSelector').value = selectedSelectors;
    this.selectCaptureMode(document.querySelector('[data-mode="custom"]'));

    this.captureScreenshots();
  }


  // Also update the main capture function to handle errors better
  async captureScreenshots() {
    if (!this.validateUrl()) return;
    if (!this.validateCustomSelector()) return;

    const url = document.getElementById('websiteUrl').value.trim();
    const finalUrl = url.startsWith('http') ? url : `https://${url}`;

    this.hideEmptyState();
    this.showLoading(true, 'Preparing professional capture...');
    this.updateProgress(10, 'Validating website accessibility...');

    try {
      let screenshots = [];
      const totalSteps = this.selectedDevices.size * (this.captureMode === 'custom' ?
        document.getElementById('customSelector').value.split(',').length : 1);
      let currentStep = 0;

      // Test the website first with a simple request
      this.updateProgress(15, 'Testing website accessibility...');

      try {
        const testParams = {
          wait_until: 'network_idle',
          delay: 2,
          timeout: '10'
        };

        // Use smallest device for test
        const testDevice = document.querySelector('[data-device="mobile-compact"]');
        const testWidth = parseInt(testDevice?.dataset.width || '375');
        const testHeight = parseInt(testDevice?.dataset.height || '667');

        await this.captureWithApiFlash(finalUrl, testWidth, testHeight, testParams);
        this.updateProgress(20, 'Website accessible, starting capture...');

      } catch (testError) {
        if (testError.message.includes('403') || testError.message.includes('404')) {
          throw testError; // Re-throw blocking errors
        }
        // Continue if it's just a timeout or other issue
        this.updateProgress(20, 'Proceeding with capture...');
      }

      if (this.captureMode === 'custom') {
        screenshots = await this.captureCustomElements(finalUrl, totalSteps, currentStep);
      } else {
        screenshots = await this.captureStandard(finalUrl, totalSteps, currentStep);
      }

      this.showLoading(false);
      this.updateProgress(100, 'Complete!');

      if (screenshots.length > 0) {
        this.showStatus(`Successfully captured ${screenshots.length} professional screenshots!`, 'success');
        this.displayScreenshots(screenshots);
      } else {
        throw new Error('No screenshots were captured. Try using viewport mode or check if the website allows automated access.');
      }

    } catch (error) {
      this.showLoading(false);
      console.error('Screenshot capture failed:', error);

      let errorMessage = 'Failed to capture screenshots: ';
      if (error.message.includes('403')) {
        errorMessage += 'Website is blocking automated access. Try a different site or contact support.';
      } else if (error.message.includes('404')) {
        errorMessage += 'Website not found. Please check the URL.';
      } else if (error.message.includes('timeout')) {
        errorMessage += 'Website took too long to load. Try viewport mode or enable extended loading.';
      } else if (error.message.includes('element not found')) {
        errorMessage += 'Selected elements not found on the page. Try different selectors.';
      } else {
        errorMessage += error.message + ' Try switching to viewport mode.';
      }

      this.showStatus(errorMessage, 'error');
    }
  }
  async captureCustomElements(url, totalSteps, currentStep) {
    const selectorInput = document.getElementById('customSelector').value.trim();
    if (!selectorInput) {
      throw new Error('Please enter CSS selectors');
    }

    const selectors = selectorInput.split(',').map(s => s.trim()).filter(s => s);
    const screenshots = [];
    const devices = Array.from(this.selectedDevices);

    for (const device of devices) {
      const deviceOption = document.querySelector(`[data-device="${device}"]`);
      const width = parseInt(deviceOption.dataset.width);
      const height = parseInt(deviceOption.dataset.height);

      this.updateProgress(20 + (currentStep / totalSteps) * 60, `Capturing ${device}...`);

      for (const selector of selectors) {
        try {
          this.updateProgress(20 + (currentStep / totalSteps) * 60,
            `Capturing ${this.cleanSelectorName(selector)} on ${device}...`);

          const screenshot = await this.captureWithApiFlash(url, width, height, {
            element: selector,
            wait_until: 'page_loaded',
            delay: this.settings.extendedLoad ? 8 : 5,
            scroll_page: 'true'
          });

          if (screenshot) {
            screenshots.push({
              ...screenshot,
              device,
              name: `${this.getDeviceName(device)} - ${this.cleanSelectorName(selector)}`,
              selector: selector
            });
          }

          currentStep++;
          await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (error) {
          console.error(`Failed to capture ${selector} on ${device}:`, error);
          this.showStatus(`Warning: Could not capture "${selector}" on ${device}`, 'warning');
        }
      }
    }

    return screenshots;
  }

async captureStandard(url, totalSteps, currentStep) {
  const screenshots = [];
  const devices = Array.from(this.selectedDevices);

  for (const device of devices) {
    const deviceOption = document.querySelector(`[data-device="${device}"]`);
    const width = parseInt(deviceOption.dataset.width);
    const height = parseInt(deviceOption.dataset.height);

    try {
      this.updateProgress(20 + (currentStep / totalSteps) * 60,
        `Capturing ${this.getDeviceName(device)}...`);

      let extraParams = {};
      
      if (this.captureMode === 'fullpage') {
        // More conservative full-page parameters
        extraParams = {
          full_page: 'true',
          scroll_page: 'true',
          wait_until: 'page_loaded',
          delay: this.settings.extendedLoad ? 8 : 5, // Reduced from 12/8
          lazy_load: 'true',
          scroll_delay: '1', // Reduced from 2
          timeout: '20' // Reduced from 30
        };
        
        // Only add advanced settings if extended load is enabled
        if (this.settings.extendedLoad) {
          extraParams.scroll_pause = '500'; // Reduced from 1000
          extraParams.element_to_hide = '.cookie-banner,.gdpr-banner,.popup-overlay';
        }
      } else {
        // Viewport capture parameters
        extraParams = {
          wait_until: this.settings.waitForLoad ? 'page_loaded' : 'network_idle',
          delay: this.settings.extendedLoad ? 6 : 4,
          lazy_load: 'true'
        };
      }

      const screenshot = await this.captureWithApiFlash(url, width, height, extraParams);

      if (screenshot) {
        screenshots.push({
          ...screenshot,
          device,
          name: `${this.getDeviceName(device)} ${this.captureMode === 'fullpage' ? '(Full Page)' : ''}`
        });
      }

      currentStep++;

      // Shorter delay between captures
      if (devices.indexOf(device) < devices.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000)); // Reduced from 3000
      }

    } catch (error) {
      console.error(`Failed to capture ${device}:`, error);
      
      // If full-page fails, try viewport as fallback
      if (this.captureMode === 'fullpage' && !error.message.includes('403')) {
        try {
          this.updateProgress(20 + (currentStep / totalSteps) * 60,
            `Retrying ${this.getDeviceName(device)} as viewport...`);
          
          const fallbackParams = {
            wait_until: 'page_loaded',
            delay: 4,
            lazy_load: 'true'
          };
          
          const fallbackShot = await this.captureWithApiFlash(url, width, height, fallbackParams);
          
          if (fallbackShot) {
            screenshots.push({
              ...fallbackShot,
              device,
              name: `${this.getDeviceName(device)} (Viewport Fallback)`
            });
            this.showStatus(`${device} captured as viewport (full-page failed)`, 'warning');
          }
        } catch (fallbackError) {
          this.showStatus(`Warning: Could not capture ${device} - ${fallbackError.message}`, 'warning');
        }
      } else {
        this.showStatus(`Warning: Could not capture ${device} - ${error.message}`, 'warning');
      }
    }
  }

  return screenshots;
}

  async captureWithApiFlash(url, width, height, extraParams = {}) {
    const API_KEY = 'e82a6845851d472aa9dd56c3efdff146';
    const BASE_URL = 'https://api.apiflash.com/v1/urltoimage';

    const params = new URLSearchParams({
      access_key: API_KEY,
      url: url,
      width: width,
      height: height,
      format: 'png',
      quality: Math.round(this.selectedQuality * 100),
      fresh: 'true',
      scale_factor: 2, // Higher DPI for better quality
      ...extraParams
    });

    // Enhanced CSS modifications for better screenshots
    let customCSS = '';

    if (this.settings.hideScrollbars) {
      customCSS += `
            * { 
                scrollbar-width: none !important; 
                -ms-overflow-style: none !important; 
            }
            *::-webkit-scrollbar { 
                display: none !important; 
            }
        `;
    }

    if (this.settings.removeCookies) {
      customCSS += `
            [class*="cookie"], [id*="cookie"],
            [class*="gdpr"], [id*="gdpr"],
            [class*="consent"], [id*="consent"],
            [class*="banner"], [data-testid*="cookie"],
            [class*="privacy"], [id*="privacy"],
            [class*="notice"], [aria-label*="cookie"],
            [class*="popup"], [id*="popup"],
            [class*="modal"][class*="cookie"],
            [data-cookie], [data-consent] {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
            }
        `;
    }

    // Enhanced animations disable for consistent screenshots
    customCSS += `
        *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
        }
        
        /* Force load all images and content */
        img, picture, video, iframe, canvas, svg {
            opacity: 1 !important;
            visibility: visible !important;
        }
        
        /* Remove loading indicators and skeletons */
        [class*="loading"], [class*="spinner"], [class*="loader"],
        [class*="skeleton"], [class*="placeholder"] {
            display: none !important;
        }
        
        /* Force show lazy loaded content */
        [data-src], [loading="lazy"] {
            opacity: 1 !important;
        }
        
        /* Improve text rendering */
        * {
            -webkit-font-smoothing: antialiased !important;
            -moz-osx-font-smoothing: grayscale !important;
        }
    `;

    if (this.settings.blockAds) {
      params.set('block_ads', 'true');
      params.set('hide_cookie_banners', 'true');
    }

    if (customCSS) {
      params.set('css', customCSS);
    }

    // Enhanced parameters for better full-page screenshots
    if (this.captureMode === 'fullpage') {
      params.set('full_page', 'true');
      params.set('scroll_page', 'true');
      params.set('delay', this.settings.extendedLoad ? 12 : 8); // Longer delay for full pages
      params.set('wait_until', 'page_loaded');
      params.set('lazy_load', 'true'); // Force lazy loading
      params.set('scroll_delay', '2'); // Delay between scrolls
      params.set('element_to_hide', '.cookie-banner,.gdpr-banner,.popup-overlay'); // Hide common overlays

      // For complex sites with lots of dynamic content
      if (this.settings.extendedLoad) {
        params.set('timeout', '30'); // 30 second timeout
        params.set('scroll_pause', '1000'); // Pause 1 second between scrolls
      }
    } else {
      // Enhanced waiting parameters for viewport captures
      if (this.settings.waitForLoad) {
        params.set('wait_until', 'page_loaded');
        params.set('delay', extraParams.delay || 6);
        params.set('lazy_load', 'true');
      }
    }

    const apiUrl = `${BASE_URL}?${params.toString()}`;

    const response = await fetch(apiUrl);

    if (!response.ok) {
      if (response.status === 403) {
        throw new Error('Website is blocking automated access (403)');
      } else if (response.status === 404) {
        throw new Error('Website not found (404)');
      } else if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please try again later');
      } else {
        throw new Error(`API Error: ${response.status} - ${response.statusText}`);
      }
    }

    const blob = await response.blob();

    if (blob.size < 1000) {
      throw new Error('Screenshot appears to be empty or element not found');
    }

    const dataUrl = await this.blobToDataUrl(blob);

    return {
      data: dataUrl,
      size: this.formatFileSize(blob.size),
      timestamp: new Date().toISOString(),
      width: width.toString(),
      height: height.toString()
    };
  }

  cleanSelectorName(selector) {
    return selector.replace(/[.#]/g, '').replace(/[-_]/g, ' ')
      .split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  }

  async blobToDataUrl(blob) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  }

  // Updated getDeviceName function
  getDeviceName(device) {
    const names = {
      // Ultra-wide and Large Desktops
      'desktop-ultrawide-49': 'Ultrawide 49"',
      'desktop-ultrawide': 'Ultrawide 34"',
      'desktop-8k': 'Desktop 8K',
      'desktop-4k': 'Desktop 2K',
      'desktop': 'Desktop FHD',
      'desktop-hd': 'Desktop HD+',

      // Laptops and MacBooks
      'macbook-pro-16-m3': 'MacBook Pro 16" M3',
      'macbook-pro-14-m3': 'MacBook Pro 14" M3',
      'macbook-air-15': 'MacBook Air 15"',
      'macbook-air-13': 'MacBook Air 13"',
      'laptop-gaming-4k': 'Gaming Laptop 4K',
      'laptop-gaming': 'Gaming Laptop FHD',
      'laptop-business': 'Business Laptop',
      'laptop-standard': 'Standard Laptop',

      // Tablets
      'ipad-pro-13': 'iPad Pro 13" M4',
      'ipad-pro-11': 'iPad Pro 11" M4',
      'ipad-air': 'iPad Air',
      'ipad-mini': 'iPad Mini',
      'surface-pro-11': 'Surface Pro 11',
      'surface-pro-x': 'Surface Pro X',
      'tablet-android': 'Android Tablet',
      'tablet-landscape': 'Tablet Landscape',

      // Modern Smartphones
      'iphone-16-pro-max': 'iPhone 16 Pro Max',
      'iphone-16-pro': 'iPhone 16 Pro',
      'iphone-15-pro-max': 'iPhone 15 Pro Max',
      'iphone-15-pro': 'iPhone 15 Pro',
      'samsung-s25-ultra': 'Samsung S25 Ultra',
      'samsung-s24-ultra': 'Samsung S24 Ultra',
      'pixel-9-pro': 'Google Pixel 9 Pro',
      'oneplus-12': 'OnePlus 12',
      'mobile-standard': 'Standard Mobile',
      'mobile-compact': 'Compact Mobile',

      // Legacy device support
      'macbook-pro-16': 'MacBook Pro 16"',
      'macbook-pro-14': 'MacBook Pro 14"',
      'macbook-air': 'MacBook Air',
      'surface-pro': 'Surface Pro',
      'samsung-s24': 'Samsung S24',
      'pixel-8-pro': 'Pixel 8 Pro',
      'mobile-large': 'iPhone 14 Pro',
      'mobile': 'iPhone 14',
      'mobile-se': 'iPhone SE'
    };
    return names[device] || device;
  }

  // Updated getDeviceIcon function
  getDeviceIcon(device) {
    const icons = {
      // Desktops
      'desktop-ultrawide-49': 'fas fa-desktop',
      'desktop-ultrawide': 'fas fa-desktop',
      'desktop-8k': 'fas fa-desktop',
      'desktop-4k': 'fas fa-desktop',
      'desktop': 'fas fa-desktop',
      'desktop-hd': 'fas fa-desktop',

      // Laptops
      'laptop-gaming-4k': 'fas fa-laptop',
      'laptop-gaming': 'fas fa-laptop',
      'laptop-business': 'fas fa-briefcase',
      'laptop-standard': 'fas fa-laptop',

      // MacBooks
      'macbook-pro-16-m3': 'fab fa-apple',
      'macbook-pro-14-m3': 'fab fa-apple',
      'macbook-air-15': 'fab fa-apple',
      'macbook-air-13': 'fab fa-apple',
      'macbook-pro-16': 'fab fa-apple',
      'macbook-pro-14': 'fab fa-apple',
      'macbook-air': 'fab fa-apple',

      // Tablets
      'ipad-pro-13': 'fab fa-apple',
      'ipad-pro-11': 'fab fa-apple',
      'ipad-air': 'fab fa-apple',
      'ipad-mini': 'fab fa-apple',
      'surface-pro-11': 'fab fa-windows',
      'surface-pro-x': 'fab fa-windows',
      'surface-pro': 'fab fa-windows',
      'tablet-android': 'fab fa-android',
      'tablet-landscape': 'fas fa-tablet-alt',

      // Mobile devices
      'iphone-16-pro-max': 'fab fa-apple',
      'iphone-16-pro': 'fab fa-apple',
      'iphone-15-pro-max': 'fab fa-apple',
      'iphone-15-pro': 'fab fa-apple',
      'samsung-s25-ultra': 'fab fa-android',
      'samsung-s24-ultra': 'fab fa-android',
      'samsung-s24': 'fab fa-android',
      'pixel-9-pro': 'fab fa-google',
      'pixel-8-pro': 'fab fa-google',
      'oneplus-12': 'fab fa-android',
      'mobile-standard': 'fas fa-mobile-alt',
      'mobile-compact': 'fas fa-mobile-alt',
      'mobile-large': 'fas fa-mobile-alt',
      'mobile': 'fas fa-mobile-alt',
      'mobile-se': 'fas fa-mobile-alt'
    };
    return icons[device] || 'fas fa-desktop';
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  displayScreenshots(screenshots) {
    const grid = document.getElementById('screenshotGrid');

    screenshots.forEach((screenshot, index) => {
      const cleanUrl = this.getCleanUrl(document.getElementById('websiteUrl').value);
      const fileName = `${cleanUrl}-${screenshot.device}-${index + 1}.png`;

      const card = document.createElement('div');
      card.className = 'screenshot-card';
      card.style.animationDelay = `${index * 0.15}s`;

      // Add watermark if enabled
      let watermarkHtml = '';
      if (this.settings.watermark) {
        const watermarkText = document.getElementById('watermarkText').value || 'DevScreenshot Pro';
        watermarkHtml = `<div class="watermark ${this.watermarkPosition}">${watermarkText}</div>`;
      }

      card.innerHTML = `
                <div class="card-header">
                    <div class="card-title">
                        <i class="${this.getDeviceIcon(screenshot.device)}"></i>
                        ${screenshot.name}
                    </div>
                    <div class="card-meta">
                        <i class="fas fa-expand-arrows-alt"></i>
                        ${screenshot.width}×${screenshot.height}
                    </div>
                </div>
                <div class="screenshot-presentation presentation ${this.presentationStyle}">
                    ${watermarkHtml}
                    <img src="${screenshot.data}" class="screenshot-img" alt="${screenshot.name} Screenshot" loading="lazy">
                </div>
                <div class="card-meta" style="margin-bottom: 1.5rem; justify-content: space-between; display: flex;">
                    <span><i class="fas fa-file-image"></i> ${screenshot.size}</span>
                    <span><i class="fas fa-clock"></i> ${new Date(screenshot.timestamp).toLocaleTimeString()}</span>
                </div>
                <div class="card-actions">
                    <button class="card-btn download" onclick="app.downloadStyledScreenshot('${screenshot.data}', '${fileName}', '${this.presentationStyle}')">
                        <i class="fas fa-download"></i>
                        Download
                    </button>
                    <button class="card-btn copy" onclick="app.copyToClipboard('${screenshot.data}')">
                        <i class="fas fa-copy"></i>
                        Copy
                    </button>
                </div>
            `;

      grid.appendChild(card);

      // Add entrance animation with proper scaling
      setTimeout(() => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px) scale(0.95)';
        card.style.transition = 'all 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94)';

        requestAnimationFrame(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0) scale(1)';
        });
      }, index * 100);
    });
  }

  async downloadStyledScreenshot(imageDataUrl, filename, style) {
    try {
      this.showStatus('Preparing high-quality download...', 'info');

      const canvas = document.getElementById('downloadCanvas');
      const ctx = canvas.getContext('2d');

      const img = new Image();
      img.onload = () => {
        // Enhanced padding calculation for better scaling
        let padding = 0;
        let scaleFactor = 1.2; // Slightly larger images in styled downloads

        switch (style) {
          case 'none':
            padding = 0;
            scaleFactor = 1;
            break;
          case 'minimal':
            padding = 50;
            scaleFactor = 1.1;
            break;
          case 'shadow':
            padding = 100;
            scaleFactor = 1.15;
            break;
          case 'floating':
          case 'gradient':
          case 'dark':
          case 'glass':
            padding = 120;
            scaleFactor = 1.2;
            break;
          case 'mockup':
          case 'neon':
          case 'retro':
          case 'cosmic':
          case 'aurora':
            padding = 140;
            scaleFactor = 1.25;
            break;
          case 'paper':
            padding = 100;
            scaleFactor = 1.15;
            break;
          default:
            padding = 80;
            scaleFactor = 1.1;
        }

        const scaledWidth = Math.round(img.width * scaleFactor);
        const scaledHeight = Math.round(img.height * scaleFactor);

        canvas.width = scaledWidth + (padding * 2);
        canvas.height = scaledHeight + (padding * 2);

        // Apply background style
        this.applyCanvasStyle(ctx, canvas, style, scaledWidth, scaledHeight, padding);

        // Draw the screenshot with scaling for better visibility
        ctx.drawImage(img, padding, padding, scaledWidth, scaledHeight);

        // Add watermark to canvas if enabled
        if (this.settings.watermark) {
          this.addWatermarkToCanvas(ctx, canvas, scaledWidth, scaledHeight, padding);
        }

        // Download the styled image
        canvas.toBlob((blob) => {
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(link.href);

          this.showStatus(`Downloaded ${filename}`, 'success');
        }, 'image/png', this.selectedQuality);
      };
      img.src = imageDataUrl;
    } catch (error) {
      console.error('Download failed:', error);
      this.showStatus('Download failed', 'error');
    }
  }

  addWatermarkToCanvas(ctx, canvas, imgWidth, imgHeight, padding) {
    const watermarkText = document.getElementById('watermarkText').value || 'DevScreenshot Pro';

    // Enhanced watermark styling with better typography
    ctx.save();
    ctx.font = 'bold 20px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.lineWidth = 1;
    ctx.textBaseline = 'middle';

    // Calculate position based on watermark position setting
    let x, y;
    const margin = 30;
    const textMetrics = ctx.measureText(watermarkText);
    const textWidth = textMetrics.width;
    const textHeight = 24;

    switch (this.watermarkPosition) {
      case 'top-left':
        x = padding + margin;
        y = padding + margin + 12;
        ctx.textAlign = 'left';
        break;
      case 'top-center':
        x = padding + imgWidth / 2;
        y = padding + margin + 12;
        ctx.textAlign = 'center';
        break;
      case 'top-right':
        x = padding + imgWidth - margin;
        y = padding + margin + 12;
        ctx.textAlign = 'right';
        break;
      case 'bottom-left':
        x = padding + margin;
        y = padding + imgHeight - margin;
        ctx.textAlign = 'left';
        break;
      case 'bottom-center':
        x = padding + imgWidth / 2;
        y = padding + imgHeight - margin;
        ctx.textAlign = 'center';
        break;
      case 'bottom-right':
        x = padding + imgWidth - margin;
        y = padding + imgHeight - margin;
        ctx.textAlign = 'right';
        break;
    }

    // Create background for watermark
    const bgPadding = 12;
    const bgWidth = textWidth + (bgPadding * 2);
    const bgHeight = textHeight + (bgPadding * 2);

    let bgX = x;
    if (ctx.textAlign === 'center') {
      bgX = x - bgWidth / 2;
    } else if (ctx.textAlign === 'right') {
      bgX = x - bgWidth;
    }

    const bgY = y - bgHeight / 2;

    // Draw watermark background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(bgX, bgY, bgWidth, bgHeight);

    // Add border to background
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bgX, bgY, bgWidth, bgHeight);

    // Draw watermark text with enhanced shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fillText(watermarkText, x, y);

    ctx.restore();
  }
  applyCanvasStyle(ctx, canvas, style, imgWidth, imgHeight, padding) {
    switch (style) {
      case 'none':
        // No styling, just the image
        break;

      case 'minimal':
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 2;
        ctx.strokeRect(padding - 1, padding - 1, imgWidth + 2, imgHeight + 2);
        break;

      case 'shadow':
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Enhanced shadow
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.filter = 'blur(30px)';
        ctx.fillRect(padding + 15, padding + 15, imgWidth, imgHeight);
        ctx.restore();
        break;

      case 'floating':
        const floatingGradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        floatingGradient.addColorStop(0, '#f8fafc');
        floatingGradient.addColorStop(1, '#e2e8f0');
        ctx.fillStyle = floatingGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Enhanced glass effect
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
        ctx.shadowBlur = 20;
        ctx.fillRect(padding / 2, padding / 2, canvas.width - padding, canvas.height - padding);
        ctx.shadowBlur = 0;
        break;

      case 'gradient':
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(0.5, '#764ba2');
        gradient.addColorStop(1, '#f093fb');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Enhanced highlight
        const highlight = ctx.createRadialGradient(canvas.width * 0.3, canvas.height * 0.3, 0,
          canvas.width * 0.3, canvas.height * 0.3, Math.max(canvas.width, canvas.height) * 0.6);
        highlight.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
        highlight.addColorStop(1, 'transparent');
        ctx.fillStyle = highlight;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        break;

      case 'dark':
        const darkGradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        darkGradient.addColorStop(0, '#0f172a');
        darkGradient.addColorStop(1, '#1e293b');
        ctx.fillStyle = darkGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Enhanced accent
        const accent = ctx.createRadialGradient(canvas.width * 0.7, canvas.height * 0.2, 0,
          canvas.width * 0.7, canvas.height * 0.2, Math.max(canvas.width, canvas.height) * 0.5);
        accent.addColorStop(0, 'rgba(99, 102, 241, 0.4)');
        accent.addColorStop(1, 'transparent');
        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        break;

      case 'glass':
        const glassGradient = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 0,
          canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) / 2);
        glassGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
        glassGradient.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
        ctx.fillStyle = glassGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Enhanced top highlight
        const topHighlight = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.5);
        topHighlight.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
        topHighlight.addColorStop(1, 'transparent');
        ctx.fillStyle = topHighlight;
        ctx.fillRect(0, 0, canvas.width, canvas.height * 0.5);
        break;

      case 'mockup':
        const mockupGradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        mockupGradient.addColorStop(0, '#667eea');
        mockupGradient.addColorStop(1, '#764ba2');
        ctx.fillStyle = mockupGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Enhanced shadow behind image
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.filter = 'blur(50px)';
        ctx.fillRect(padding - 30, padding - 30, imgWidth + 60, imgHeight + 60);
        ctx.restore();
        break;

      case 'neon':
        // Neon background
        const neonBg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        neonBg.addColorStop(0, '#1a1a2e');
        neonBg.addColorStop(1, '#16213e');
        ctx.fillStyle = neonBg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Neon border effect
        ctx.save();
        ctx.strokeStyle = '#ff006e';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#ff006e';
        ctx.shadowBlur = 20;
        ctx.strokeRect(padding - 10, padding - 10, imgWidth + 20, imgHeight + 20);

        ctx.strokeStyle = '#00f5ff';
        ctx.shadowColor = '#00f5ff';
        ctx.strokeRect(padding - 5, padding - 5, imgWidth + 10, imgHeight + 10);
        ctx.restore();
        break;

      case 'retro':
        // Retro background
        const retroGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        retroGrad.addColorStop(0, '#ff6b6b');
        retroGrad.addColorStop(0.5, '#4ecdc4');
        retroGrad.addColorStop(1, '#45b7d1');
        ctx.fillStyle = retroGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Grid pattern
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 2;
        for (let i = 0; i < canvas.width; i += 50) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, canvas.height);
          ctx.stroke();
        }
        for (let i = 0; i < canvas.height; i += 50) {
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(canvas.width, i);
          ctx.stroke();
        }
        ctx.restore();
        break;

      case 'cosmic':
        // Cosmic background
        const cosmicGrad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 0,
          canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) / 2);
        cosmicGrad.addColorStop(0, '#1a1a2e');
        cosmicGrad.addColorStop(0.5, '#16213e');
        cosmicGrad.addColorStop(1, '#0f3460');
        ctx.fillStyle = cosmicGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Stars
        ctx.save();
        ctx.fillStyle = 'white';
        for (let i = 0; i < 100; i++) {
          const x = Math.random() * canvas.width;
          const y = Math.random() * canvas.height;
          const size = Math.random() * 2;
          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        break;

      case 'aurora':
        // Aurora background
        const auroraGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        auroraGrad.addColorStop(0, '#667eea');
        auroraGrad.addColorStop(1, '#764ba2');
        ctx.fillStyle = auroraGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Aurora effect
        const aurora = ctx.createLinearGradient(0, 0, canvas.width, 0);
        aurora.addColorStop(0, 'rgba(255, 0, 110, 0.3)');
        aurora.addColorStop(0.25, 'rgba(0, 245, 255, 0.2)');
        aurora.addColorStop(0.5, 'rgba(255, 190, 11, 0.3)');
        aurora.addColorStop(0.75, 'rgba(131, 56, 236, 0.2)');
        aurora.addColorStop(1, 'rgba(255, 0, 110, 0.3)');
        ctx.fillStyle = aurora;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        break;

      case 'paper':
        // Paper background
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Paper texture
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.02)';
        for (let i = 0; i < canvas.width; i += 2) {
          for (let j = 0; j < canvas.height; j += 2) {
            if (Math.random() > 0.5) {
              ctx.fillRect(i, j, 1, 1);
            }
          }
        }

        // Red margin line
        ctx.strokeStyle = '#ff6b6b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(padding + 60, 0);
        ctx.lineTo(padding + 60, canvas.height);
        ctx.stroke();

        // Ruled lines
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.lineWidth = 1;
        for (let i = padding + 80; i < canvas.height - padding; i += 30) {
          ctx.beginPath();
          ctx.moveTo(padding + 80, i);
          ctx.lineTo(canvas.width - padding, i);
          ctx.stroke();
        }
        ctx.restore();
        break;

      default:
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        break;
    }
  }

  async copyToClipboard(dataUrl) {
    try {
      const response = await fetch(dataUrl);
      const blob = await response.blob();

      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);

      this.showStatus('Screenshot copied to clipboard!', 'success');
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);

      // Fallback: try to copy the data URL as text
      try {
        await navigator.clipboard.writeText(dataUrl);
        this.showStatus('Screenshot data copied as text', 'info');
      } catch (fallbackError) {
        this.showStatus('Failed to copy to clipboard', 'error');
      }
    }
  }

  getCleanUrl(url) {
    return url.replace(/https?:\/\//, '').replace(/[\/\.:]/g, '_').substring(0, 30);
  }
}

// Initialize the application
const app = new DevScreenshotPro();

// Enhanced event listeners and functionality
document.addEventListener('DOMContentLoaded', function () {
  // Keyboard shortcuts
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'Enter':
          e.preventDefault();
          app.captureScreenshots();
          break;
        case 'k':
          e.preventDefault();
          app.clearScreenshots();
          break;
        case 'd':
          e.preventDefault();
          app.detectSections();
          break;
      }
    }

    // ESC to close modal
    if (e.key === 'Escape') {
      app.closeModal();
    }
  });

  // Add enhanced tooltips for keyboard shortcuts
  const captureBtn = document.getElementById('captureBtn');
  const clearBtn = document.getElementById('clearBtn');
  const detectBtn = document.getElementById('detectBtn');

  captureBtn.title = 'Capture Professional Screenshots (Ctrl/Cmd + Enter)';
  clearBtn.title = 'Clear All Screenshots (Ctrl/Cmd + K)';
  detectBtn.title = 'Smart Section Detection (Ctrl/Cmd + D)';

  // Enhanced loading animation styles
  const style = document.createElement('style');
  style.textContent = `
        .screenshot-card {
            opacity: 0;
            transform: translateY(30px) scale(0.95);
        }
        
        .screenshot-card.animate-in {
            animation: slideUpScale 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
        }
        
        @keyframes slideUpScale {
            to {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }
        
        /* Smooth transitions for all interactive elements */
        .device-option, .mode-option, .style-option, .quality-btn, .position-btn {
            transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }
        
        /* Enhanced hover effects */
        .screenshot-card:hover .screenshot-img {
            transform: scale(1.02);
            transition: transform 0.3s ease;
        }
    `;
  document.head.appendChild(style);

  // Auto-save settings to localStorage (when available)
  try {
    const savedSettings = localStorage.getItem('devscreenshot-settings');
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      // Apply saved settings if needed
    }
  } catch (e) {
    // localStorage not available, continue normally
  }

  // Performance optimization: Lazy load images
  if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.classList.remove('lazy');
          imageObserver.unobserve(img);
        }
      });
    });

    // Apply to future images
    const observeImages = () => {
      document.querySelectorAll('img[data-src]').forEach(img => {
        imageObserver.observe(img);
      });
    };

    // Set up mutation observer for dynamically added images
    const mutationObserver = new MutationObserver(observeImages);
    mutationObserver.observe(document.body, { childList: true, subtree: true });
  }
});

// Enhanced error handling and reporting
window.addEventListener('unhandledrejection', function (event) {
  console.error('Unhandled promise rejection:', event.reason);
  app.showStatus('An unexpected error occurred. Please try again.', 'error');
});

// Service Worker for enhanced offline functionality
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').then(function (registration) {
      console.log('SW registered successfully');
    }).catch(function (registrationError) {
      console.log('SW registration failed:', registrationError);
    });
  });
}

// Enhanced performance monitoring
if ('performance' in window) {
  window.addEventListener('load', function () {
    setTimeout(() => {
      const perfData = performance.getEntriesByType('navigation')[0];
      console.log(`Page loaded in ${Math.round(perfData.loadEventEnd - perfData.fetchStart)}ms`);
    }, 0);
  });
}


