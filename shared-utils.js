/* ===============================================
   ASK&MOVE - SHARED UTILITIES
   Common JavaScript functions used across pages
   =============================================== */

// ===== MODAL MANAGEMENT =====
function openModal(modalId, overlayId) {
  // Run preloader first
  runGlobalPreloader();

  const modal = document.getElementById(modalId);
  // Default overlay naming convention if not provided
  const overlay = document.getElementById(overlayId || modalId + 'Overlay');

  if (modal) {
    modal.style.display = 'block';
    // Ensure it's centered if it was previously modified
    modal.style.position = 'fixed';
    modal.style.top = '50%';
    modal.style.left = '50%';
    modal.style.transform = 'translate(-50%, -50%)';
  }

  if (overlay) {
    overlay.style.display = 'flex';
  }
}

function closeModal(modalId, overlayId) {
  const modal = document.getElementById(modalId);
  const overlay = document.getElementById(overlayId || modalId + 'Overlay');

  if (modal) modal.style.display = 'none';
  if (overlay) overlay.style.display = 'none';
}

function toggleModal(modalId, overlayId) {
  const modal = document.getElementById(modalId);
  if (modal && modal.style.display === 'block') {
    closeModal(modalId, overlayId);
  } else {
    openModal(modalId, overlayId);
  }
}

// ===== NAVIGATION =====
// Note: These functions are kept for backward compatibility
// but should be replaced with Angular $location service in controllers

// Angular-aware navigation helper
// This will be injected by Angular when available
var angularNavigate = null;

// Set Angular navigation function (called from Angular app)
function setAngularNavigate(navigateFn) {
  angularNavigate = navigateFn;
}

function goToPage(page) {
  // Remove .html extension for Angular routing
  var path = page.replace('.html', '');

  if (angularNavigate) {
    // Use Angular routing if available
    angularNavigate('/' + path);
  } else {
    // Fallback to traditional navigation
    window.location.href = page;
  }
}

function goBack() {
  window.history.back();
}

function logout() {
  // Clear any stored user data
  localStorage.removeItem('currentUser');
  localStorage.removeItem('userRole');

  if (angularNavigate) {
    angularNavigate('/');
  } else {
    window.location.href = 'login.html';
  }
}

function goHome() {
  if (angularNavigate) {
    angularNavigate('/home');
  } else {
    window.location.href = 'home.html';
  }
}

// ===== LOADER MANAGEMENT =====
function showLoader(loaderId) {
  const loader = document.getElementById(loaderId || 'loader');
  if (loader) {
    loader.style.display = 'block';
    loader.classList.add('show');
  }
}

function hideLoader(loaderId) {
  const loader = document.getElementById(loaderId || 'loader');
  if (loader) {
    loader.style.display = 'none';
    loader.classList.remove('show');
  }
}

// ===== LOCAL STORAGE UTILITIES =====
function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.error('Error saving to localStorage:', e);
    return false;
  }
}

function getFromStorage(key, defaultValue = null) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    console.error('Error reading from localStorage:', e);
    return defaultValue;
  }
}

function removeFromStorage(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (e) {
    console.error('Error removing from localStorage:', e);
    return false;
  }
}

// ===== FORM VALIDATION =====
function validateInput(inputId, errorMessage) {
  const input = document.getElementById(inputId);
  if (!input) return false;

  const value = input.value.trim();
  if (!value) {
    if (errorMessage) alert(errorMessage);
    input.focus();
    return false;
  }
  return true;
}

function validateForm(inputIds, errorMessages) {
  for (let i = 0; i < inputIds.length; i++) {
    if (!validateInput(inputIds[i], errorMessages[i])) {
      return false;
    }
  }
  return true;
}

// ===== DATE/TIME UTILITIES =====
function formatDate(date) {
  if (!(date instanceof Date)) date = new Date();

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

function getCurrentTime() {
  return new Date().toLocaleTimeString();
}

// ===== SHARED UTILITIES =====
window.onload = function () {
  runGlobalPreloader();
};

/**
 * Global preloader that shows for 2 seconds on page load or on demand.
 * @param {boolean} stayVisible - If true, doesn't auto-hide (manual hide required)
 */
function runGlobalPreloader(stayVisible = false) {
  // Check if already exists, else inject
  let preloader = document.getElementById('globalPreloader');
  if (!preloader) {
    preloader = document.createElement('div');
    preloader.id = 'globalPreloader';
    preloader.className = 'global-preloader';
    preloader.innerHTML = `
      <div class="preloader-content">
        <img src="logo.png" alt="Logo" class="preloader-logo">
        <div class="circular-loader"></div>
      </div>
    `;
    document.body.appendChild(preloader);
  }

  // Show it
  preloader.classList.remove('fade-out');
  preloader.style.display = 'flex';

  if (!stayVisible) {
    setTimeout(() => {
      preloader.classList.add('fade-out');
      setTimeout(() => { preloader.style.display = 'none'; }, 500); // Wait for transition
    }, 500); // Stay for 0.5 seconds instead of 2
  }
}

// ===== PAYMENT UTILITIES =====
function showPaymentSuccess(message, callback) {
  const overlay = document.getElementById('successOverlay');
  const modal = document.getElementById('successModal');

  if (overlay) overlay.style.display = 'block';
  if (modal) {
    modal.style.display = 'block';
    modal.classList.add('show');
  }

  // Auto-close after delay if callback provided
  if (callback && typeof callback === 'function') {
    setTimeout(() => {
      closePaymentSuccess();
      callback();
    }, 2000);
  }
}

function closePaymentSuccess() {
  const overlay = document.getElementById('successOverlay');
  const modal = document.getElementById('successModal');

  if (overlay) overlay.style.display = 'none';
  if (modal) {
    modal.style.display = 'none';
    modal.classList.remove('show');
  }
}

// ===== RAZORPAY INTEGRATION =====
/**
 * Unified function to initiate Razorpay payment
 * @param {Object} paymentData - { amount, description, customerDetails }
 * @param {Function} successCallback - Called on successful verification
 * @param {Function} errorCallback - Called on error or cancellation
 */
function initiatePayment(paymentData, successCallback, errorCallback) {
  // Ensure amount is in paise (Razorpay requirement)
  const amountInPaise = Math.round(paymentData.amount * 100);

  // 1. Fetch Config from Backend
  fetch('/api/payment/config')
    .then(res => res.json())
    .then(config => {
      if (!config.success) throw new Error('Failed to fetch config');

      // 2. Create Order on Backend
      return fetch('/api/payment/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: paymentData.currency || 'INR',
          notes: paymentData.notes || {}
        })
      }).then(response => response.json())
        .then(orderData => {
          if (!orderData.success) {
            throw new Error(orderData.message || 'Failed to create order');
          }

          // 3. Open Razorpay Checkout
          const options = {
            key: config.key, // Use key from config
            amount: orderData.amount,
            currency: orderData.currency,
            name: 'Ask&Move',
            description: paymentData.description || 'Service Payment',
            order_id: orderData.id,
            handler: function (response) {
              // 4. Verify Payment
              fetch('/api/payment/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature
                })
              })
                .then(verifyRes => {
                  if (!verifyRes.ok) throw new Error('Payment verification server error');
                  return verifyRes.json();
                })
                .then(verifyData => {
                  if (verifyData.success && verifyData.verified) {
                    if (successCallback) successCallback(verifyData);
                  } else {
                    if (errorCallback) errorCallback({ message: verifyData.message || 'Verification failed' });
                  }
                })
                .catch(err => {
                  console.error('Verification Error:', err);
                  if (errorCallback) errorCallback(err);
                });
            },
            prefill: paymentData.customerDetails || {},
            theme: { color: '#ff9800' }
          };

          const rzp = new Razorpay(options);
          rzp.open();
        });
    })
    .catch(err => {
      console.error('Payment Error:', err);
      if (errorCallback) errorCallback(err);
      else alert('Payment initialization failed: ' + err.message);
    });
}

// ===== COORDINATE UTILITIES (for maps) =====
function randomCoordinate(baseLng, baseLat, range = 0.04) {
  return [
    baseLng + Math.random() * range,
    baseLat + Math.random() * range
  ];
}

// ===== ANIMATION UTILITIES =====
function animateElement(elementId, animationClass, duration = 1000) {
  const element = document.getElementById(elementId);
  if (!element) return;

  element.classList.add(animationClass);

  setTimeout(() => {
    element.classList.remove(animationClass);
  }, duration);
}

// ===== DEBOUNCE UTILITY =====
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// ===== CART UTILITIES (for food/product pages) =====
const CartUtils = {
  getCart: function () {
    return getFromStorage('cart', {});
  },

  saveCart: function (cart) {
    return saveToStorage('cart', cart);
  },

  addItem: function (itemKey, quantity = 1) {
    const cart = this.getCart();
    cart[itemKey] = (cart[itemKey] || 0) + quantity;
    this.saveCart(cart);
    return cart;
  },

  removeItem: function (itemKey) {
    const cart = this.getCart();
    delete cart[itemKey];
    this.saveCart(cart);
    return cart;
  },

  updateQuantity: function (itemKey, quantity) {
    const cart = this.getCart();
    if (quantity <= 0) {
      delete cart[itemKey];
    } else {
      cart[itemKey] = quantity;
    }
    this.saveCart(cart);
    return cart;
  },

  clearCart: function () {
    removeFromStorage('cart');
  },

  getTotal: function (priceMap) {
    const cart = this.getCart();
    let total = 0;
    for (const key in cart) {
      if (priceMap[key]) {
        total += priceMap[key] * cart[key];
      }
    }
    return total;
  }
};

// ===== CONSOLE LOG HELPER (for debugging) =====
function log(message, data) {
  if (typeof console !== 'undefined') {
    console.log(`[Ask&Move] ${message}`, data || '');
  }
}
