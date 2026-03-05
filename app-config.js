/* ===============================================
   ASK&MOVE - ANGULARJS APP CONFIGURATION
   Shared AngularJS module, services, and filters
   =============================================== */

// ===== MAIN APP MODULE =====
var askMoveApp = angular.module('askMoveApp', ['ngRoute']);

// ===== SHARED SERVICES =====

// ----- Order Service -----
askMoveApp.factory('OrderService', function () {
    var orderData = {
        food: null,
        restaurant: null,
        price: 0,
        mode: null,
        location: '',
        destination: '',
        transport: '',
        transportDetails: '',
        items: []
    };

    return {
        getOrder: function () {
            return orderData;
        },

        setOrder: function (data) {
            angular.extend(orderData, data);
        },

        resetOrder: function () {
            orderData = {
                food: null,
                restaurant: null,
                price: 0,
                mode: null,
                location: '',
                destination: '',
                transport: '',
                transportDetails: '',
                items: []
            };
        },

        addItem: function (item) {
            orderData.items.push(item);
        },

        removeItem: function (index) {
            orderData.items.splice(index, 1);
        },

        getTotal: function () {
            return orderData.items.reduce(function (sum, item) {
                return sum + (item.price * item.quantity);
            }, 0);
        }
    };
});

// ----- User Service -----
askMoveApp.factory('UserService', function ($http, $q) {
    var currentUser = null;
    var userRole = null;
    var token = localStorage.getItem('token');

    // Load basic info from localStorage initially
    var storedUser = JSON.parse(localStorage.getItem('currentUser'));
    if (storedUser) {
        currentUser = storedUser.name;
        userRole = storedUser.role;
    }

    return {
        register: function (userData) {
            return $http.post('http://127.0.0.1:5001/api/auth/register', userData)
                .then(function (response) {
                    return response.data;
                })
                .catch(function (error) {
                    return $q.reject(error.data || { message: 'Registration failed' });
                });
        },

        login: function (email, password) {
            return $http.post('http://127.0.0.1:5001/api/auth/login', { email: email, password: password })
                .then(function (response) {
                    var data = response.data.data;
                    currentUser = data.user.name;
                    userRole = data.user.role;
                    token = data.token;

                    localStorage.setItem('token', token);
                    localStorage.setItem('currentUser', JSON.stringify(data.user));

                    return data;
                })
                .catch(function (error) {
                    return $q.reject(error.data || { message: 'Login failed' });
                });
        },

        logout: function () {
            return $http.post('http://127.0.0.1:5001/api/auth/logout')
                .finally(function () {
                    currentUser = null;
                    userRole = null;
                    token = null;
                    localStorage.removeItem('token');
                    localStorage.removeItem('currentUser');
                    localStorage.removeItem('userRole');
                });
        },

        checkAuth: function () {
            return $http.get('http://127.0.0.1:5001/api/auth/me')
                .then(function (response) {
                    var user = response.data.data;
                    currentUser = user.name;
                    userRole = user.role;
                    localStorage.setItem('currentUser', JSON.stringify(user));
                    return user;
                })
                .catch(function (error) {
                    this.logout();
                    return $q.reject(error);
                }.bind(this));
        },

        getCurrentUser: function () {
            return currentUser;
        },

        getUserRole: function () {
            return userRole;
        },

        isLoggedIn: function () {
            return currentUser !== null;
        },

        isAdmin: function () {
            return userRole === 'admin';
        },

        isDriver: function () {
            return userRole === 'driver';
        }
    };
});

// ----- Payment Service -----
askMoveApp.factory('PaymentService', function ($http, $q) {
    return {
        // Initialize Razorpay order on backend
        createOrder: function (amount, currency) {
            currency = currency || 'INR';

            return $http.post('/api/payment/create-order', {
                amount: amount,
                currency: currency
            }).then(function (response) {
                return response.data;
            }).catch(function (error) {
                console.error('Error creating order:', error);
                return $q.reject(error);
            });
        },

        // Open Razorpay checkout
        processPayment: function (orderData, successCallback, errorCallback) {
            // Fetch public key from backend first
            $http.get('/api/payment/config').then(function (configResponse) {
                var options = {
                    key: configResponse.data.key,
                    amount: orderData.amount,
                    currency: orderData.currency || 'INR',
                    name: 'Ask&Move',
                    description: orderData.description || 'Order Payment',
                    order_id: orderData.orderId,
                    handler: function (response) {
                        // Verify payment on backend
                        $http.post('/api/payment/verify', {
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature
                        }).then(function (verifyResponse) {
                            if (successCallback) {
                                successCallback({
                                    orderId: response.razorpay_order_id,
                                    paymentId: response.razorpay_payment_id,
                                    signature: response.razorpay_signature,
                                    verified: verifyResponse.data.verified
                                });
                            }
                        }).catch(function (error) {
                            if (errorCallback) {
                                errorCallback({
                                    error: 'Payment verification failed',
                                    message: error.data?.message || 'Please contact support'
                                });
                            }
                        });
                    },
                    prefill: {
                        name: orderData.customerName || '',
                        email: orderData.customerEmail || '',
                        contact: orderData.customerPhone || ''
                    },
                    notes: orderData.notes || {},
                    theme: {
                        color: '#ff9800'
                    },
                    modal: {
                        ondismiss: function () {
                            if (errorCallback) {
                                errorCallback({
                                    error: 'Payment cancelled',
                                    message: 'Payment was cancelled by user'
                                });
                            }
                        }
                    }
                };

                var rzp = new Razorpay(options);
                rzp.open();
            }).catch(function (error) {
                if (errorCallback) {
                    errorCallback({
                        error: 'Configuration failed',
                        message: 'Could not fetch payment configuration'
                    });
                }
            });
        },

        getPaymentMethods: function () {
            return ['UPI', 'Card', 'Wallet', 'Net Banking'];
        }
    };
});

// ----- Rides Service -----
askMoveApp.factory('RidesService', function ($http, $q) {
    return {
        getActiveDrivers: function () {
            return $http.get('http://127.0.0.1:5001/api/rides/active')
                .then(function (response) {
                    return response.data.data.drivers;
                });
        },
        estimateRide: function (estimateData) {
            return $http.post('http://127.0.0.1:5001/api/rides/estimate', estimateData)
                .then(function (response) {
                    return response.data;
                });
        },
        bookRide: function (rideData) {
            return $http.post('http://127.0.0.1:5001/api/rides/book', rideData)
                .then(function (response) {
                    return response.data;
                });
        }
    };
});

// ----- Inventory Service -----
askMoveApp.factory('InventoryService', function ($http) {
    return {
        getRestaurants: function (city) {
            return $http.get('http://127.0.0.1:5001/api/inventory/restaurants', { params: { city: city } })
                .then(function (response) {
                    return response.data.data;
                });
        },
        getProducts: function (category, city) {
            return $http.get('http://127.0.0.1:5001/api/inventory/products', { params: { category: category, city: city } })
                .then(function (response) {
                    return response.data.data;
                });
        },
        getTravelServices: function (type, origin, destination) {
            return $http.get('http://127.0.0.1:5001/api/inventory/travel', { params: { type: type, origin: origin, destination: destination } })
                .then(function (response) {
                    return response.data.data;
                });
        }
    };
});

// ----- Admin Service -----
askMoveApp.factory('AdminService', function ($http) {
    return {
        getStats: function () {
            return $http.get('http://127.0.0.1:5001/api/admin/stats')
                .then(function (response) {
                    return response.data;
                });
        },
        processAIQuery: function (prompt) {
            return $http.post('http://127.0.0.1:5001/api/admin/ai-query', { prompt: prompt })
                .then(function (response) {
                    return response.data;
                });
        }
    };
});

// ----- Location Service -----
askMoveApp.factory('LocationService', function () {
    return {
        getCurrentLocation: function (successCallback, errorCallback) {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    function (position) {
                        if (successCallback) {
                            successCallback({
                                lat: position.coords.latitude,
                                lng: position.coords.longitude
                            });
                        }
                    },
                    function (error) {
                        if (errorCallback) {
                            errorCallback(error);
                        }
                    }
                );
            } else {
                if (errorCallback) {
                    errorCallback({ message: 'Geolocation not supported' });
                }
            }
        },

        calculateDistance: function (lat1, lng1, lat2, lng2) {
            // Haversine formula for distance calculation
            var R = 6371; // Radius of Earth in km
            var dLat = (lat2 - lat1) * Math.PI / 180;
            var dLng = (lng2 - lng1) * Math.PI / 180;

            var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLng / 2) * Math.sin(dLng / 2);

            var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            var distance = R * c;

            return distance.toFixed(2);
        }
    };
});

// ===== SHARED FILTERS =====

// ----- Currency Filter -----
askMoveApp.filter('currency', function () {
    return function (amount) {
        if (!amount && amount !== 0) return '';
        return '₹' + parseFloat(amount).toFixed(2);
    };
});

// ----- Date Format Filter -----
askMoveApp.filter('dateFormat', function () {
    return function (date) {
        if (!date) return '';

        var d = new Date(date);
        var day = String(d.getDate()).padStart(2, '0');
        var month = String(d.getMonth() + 1).padStart(2, '0');
        var year = d.getFullYear();

        return day + '/' + month + '/' + year;
    };
});

// ----- Time Format Filter -----
askMoveApp.filter('timeFormat', function () {
    return function (date) {
        if (!date) return '';
        var d = new Date(date);
        return d.toLocaleTimeString();
    };
});

// ===== SHARED DIRECTIVES =====

// ----- Loading Spinner Directive -----
askMoveApp.directive('loadingSpinner', function () {
    return {
        restrict: 'E',
        template: '<div class="loader"><div class="spinner"></div></div>',
        scope: {
            show: '='
        },
        link: function (scope, element) {
            scope.$watch('show', function (newVal) {
                if (newVal) {
                    element.find('.loader').css('display', 'block');
                } else {
                    element.find('.loader').css('display', 'none');
                }
            });
        }
    };
});

// ===== CONSTANTS =====
askMoveApp.constant('APP_CONFIG', {
    APP_NAME: 'Ask&Move',
    VERSION: '1.0.0',
    DEFAULT_LOCATION: {
        name: 'Chengalpattu',
        lat: 12.6849,
        lng: 79.9836
    },
    PAYMENT_METHODS: ['UPI', 'Card', 'Cash', 'Wallet'],
    DELIVERY_TIME: '15-30 minutes',
    API_BASE_URL: 'http://127.0.0.1:5001'
});

// ===== SHARED CONTROLLERS =====

// ----- Login Controller -----
askMoveApp.controller('LoginController', function ($scope, $location, UserService) {
    $scope.email = '';
    $scope.password = '';
    $scope.name = '';
    $scope.phone = '';
    $scope.role = 'user';
    $scope.loading = false;
    $scope.errorMessage = '';

    $scope.login = function () {
        if (!$scope.email || !$scope.password) {
            alert('Please enter email and password');
            return;
        }

        $scope.loading = true;
        $scope.errorMessage = '';

        UserService.login($scope.email, $scope.password)
            .then(function (userData) {
                $scope.loading = false;

                if (userData.user.role === 'driver') {
                    $location.path('/driver-home');
                } else if (userData.user.role === 'admin') {
                    $location.path('/dashboard');
                } else {
                    $location.path('/home');
                }
            })
            .catch(function (error) {
                $scope.loading = false;
                $scope.errorMessage = error.message || 'Login failed';
                alert($scope.errorMessage);
            });
    };

    $scope.register = function () {
        if (!$scope.name || !$scope.email || !$scope.phone || !$scope.password) {
            alert('Please fill in all fields');
            return;
        }

        $scope.loading = true;
        $scope.errorMessage = '';

        UserService.register({
            name: $scope.name,
            email: $scope.email,
            phone: $scope.phone,
            password: $scope.password,
            role: $scope.role
        })
            .then(function (data) {
                $scope.loading = false;

                // If the backend returns a token, UserService should ideally handle it,
                // but for now we'll simulate a login or just Use the returned data.
                // Re-using the login redirection logic:
                const userData = data.data.user;

                // If register response includes token, we should save it.
                // Our current UserService.register just returns response.data.
                // Let's make sure local storage is updated.
                localStorage.setItem('token', data.data.token);
                localStorage.setItem('currentUser', JSON.stringify(userData));

                alert('Registration successful! Welcome to Ask&Move.');

                if (userData.role === 'driver') {
                    $location.path('/driver-home');
                } else if (userData.role === 'admin') {
                    $location.path('/dashboard');
                } else {
                    $location.path('/home');
                }
            })
            .catch(function (error) {
                $scope.loading = false;
                $scope.errorMessage = error.message || 'Registration failed';
                alert($scope.errorMessage);
            });
    };
});

// ----- Home Controller -----
askMoveApp.controller('HomeController', function ($scope, $location, $timeout, UserService) {
    $scope.currentUser = UserService.getCurrentUser();

    let map;
    const CHENGALPATTU = [79.9836, 12.6849];

    $timeout(function () {
        if (!document.getElementById('home-map')) return;

        map = new maplibregl.Map({
            container: 'home-map',
            style: 'https://tiles.openfreemap.org/styles/liberty',
            center: CHENGALPATTU,
            zoom: 14,
            pitch: 50
        });

        new maplibregl.Marker({ color: '#ff9800' })
            .setLngLat(CHENGALPATTU)
            .addTo(map);
    }, 100);

    $scope.navigate = function (path) {
        $location.path(path);
    };

    $scope.logout = function () {
        UserService.logout();
        $location.path('/');
    };
});

// ----- Dashboard Controller -----
askMoveApp.controller('DashboardController', function ($scope, $location, $timeout, $sce, UserService, AdminService) {
    $scope.currentUser = UserService.getCurrentUser();
    $scope.sidebarOpen = false;
    $scope.showAI = false;
    $scope.aiPrompt = '';
    $scope.chatHistory = [];
    $scope.queryingAI = false;
    $scope.stats = { users: 0, drivers: 0, rides: 0, earnings: 0, sos: 0, orders: 0 };

    let map;
    const CHENGALPATTU = [79.9836, 12.6849];

    $scope.toggleSidebar = function () { $scope.sidebarOpen = !$scope.sidebarOpen; };

    $scope.loadStats = function () {
        AdminService.getStats().then(function (data) {
            if (data.success) {
                // Map the complex stats object to simple scope variables
                $scope.stats.users = data.data.counts.users || 0;
                $scope.stats.drivers = data.data.counts.drivers || 0;
                $scope.stats.orders = data.data.counts.orders || 0;
                $scope.stats.sos = data.data.counts.sos || 0;
                $scope.stats.earnings = data.data.financials?.totalRevenue || 0;
            }
        });
    };

    $timeout(function () {
        if (!document.getElementById('admin-map')) return;
        map = new maplibregl.Map({
            container: 'admin-map',
            style: 'https://tiles.openfreemap.org/styles/liberty',
            center: CHENGALPATTU,
            zoom: 12
        });
        $scope.loadStats();
    }, 100);

    $scope.sendAIQuery = function () {
        if (!$scope.aiPrompt || $scope.queryingAI) return;

        let prompt = $scope.aiPrompt;
        $scope.chatHistory.push({ role: 'user', text: $sce.trustAsHtml(prompt) });
        $scope.aiPrompt = '';
        $scope.queryingAI = true;

        AdminService.askAI(prompt).then(function (data) {
            let reply = data.data.explanation;
            if (data.data.insight) reply += '<br>💡 <b>Insight:</b> ' + data.data.insight;
            $scope.chatHistory.push({ role: 'bot', text: $sce.trustAsHtml(reply) });
        }).finally(function () {
            $scope.queryingAI = false;
        });
    };

    $scope.navigate = function (p) { $location.path(p); };
    $scope.logout = function () { UserService.logout(); $location.path('/'); };
});

askMoveApp.controller('DriverHomeController', function ($scope, $location, $timeout, UserService, $http) {
    $scope.currentUser = UserService.getCurrentUser();
    $scope.isOnline = false;
    $scope.activeRide = null;
    $scope.history = [];

    let map;
    const CHENGALPATTU = [79.9836, 12.6849];

    $scope.loadDriverData = function () {
        // Fetch history or active rides
        $http.get('http://127.0.0.1:5001/api/rides/active').then(function (res) {
            // Simplified logic for demo
        });
    };

    $timeout(function () {
        if (!document.getElementById('driver-map')) return;
        map = new maplibregl.Map({
            container: 'driver-map',
            style: 'https://tiles.openfreemap.org/styles/liberty',
            center: CHENGALPATTU,
            zoom: 13
        });
        $scope.loadDriverData();
    }, 100);

    $scope.toggleOnline = function () {
        $scope.isOnline = !$scope.isOnline;
        $http.post('http://127.0.0.1:5001/api/driver/status', { is_available: $scope.isOnline });
    };

    $scope.logout = function () { UserService.logout(); $location.path('/'); };
});

// ----- Taxi Controller -----
askMoveApp.controller('TaxiController', function ($scope, $location, $timeout, RidesService, PaymentService) {
    $scope.ride = {
        pickup: 'Chengalpattu',
        drop: 'Tambaram',
        type: 'Car',
        estimate: null
    };
    $scope.showBooking = false;
    $scope.showEstimate = false;
    $scope.estimating = false;
    $scope.sosEnabled = false;

    let map;
    const CHENGALPATTU = [79.9836, 12.6849];

    // Initialize Map
    $timeout(function () {
        if (!document.getElementById('map')) return;

        map = new maplibregl.Map({
            container: 'map',
            style: 'https://tiles.openfreemap.org/styles/liberty',
            center: CHENGALPATTU,
            zoom: 13,
            pitch: 45
        });

        map.addControl(new maplibregl.NavigationControl(), 'top-right');

        // Add active drivers
        RidesService.getActiveDrivers().then(function (drivers) {
            drivers.forEach(driver => {
                const el = document.createElement('div');
                el.innerText = driver.role === 'driver' ? '🚕' : '🚗';
                el.style.fontSize = '24px';

                new maplibregl.Marker(el)
                    .setLngLat(driver.location?.coordinates || CHENGALPATTU)
                    .addTo(map);
            });
        });
    }, 100);

    $scope.openBooking = function () { $scope.showBooking = true; };
    $scope.closeBooking = function () { $scope.showBooking = false; };

    $scope.getEstimate = function () {
        $scope.estimating = true;
        RidesService.estimateRide({
            pickup: $scope.ride.pickup,
            drop: $scope.ride.drop,
            rideType: $scope.ride.type
        }).then(function (data) {
            $scope.ride.estimate = data.data;
            $scope.showBooking = false;
            $scope.showEstimate = true;
        }).finally(function () {
            $scope.estimating = false;
        });
    };

    $scope.confirmBooking = function () {
        PaymentService.createOrder($scope.ride.estimate.fare * 100)
            .then(function (orderData) {
                PaymentService.processPayment({
                    orderId: orderData.id,
                    amount: orderData.amount,
                    description: 'Taxi Ride: ' + $scope.ride.type
                }, function (success) {
                    // Actual booking record
                    RidesService.bookRide({
                        pickup: $scope.ride.pickup,
                        drop: $scope.ride.drop,
                        rideType: $scope.ride.type,
                        fare: $scope.ride.estimate.fare,
                        distance: $scope.ride.estimate.distance
                    }).then(function () {
                        alert('Booking Confirmed! Your driver is on the way.');
                        $scope.showEstimate = false;
                        $scope.sosEnabled = true;
                        $scope.$apply();
                    });
                });
            });
    };

    $scope.triggerSOS = function () {
        $location.path('/sos');
    };

    $scope.goBack = function () {
        $location.path('/home');
    };
});

// ----- Navigation Controller -----
askMoveApp.controller('NavigationController', function ($scope, $location) {
    $scope.goBack = function () {
        $location.path('/home');
    };
});

// ----- Food Controller -----
askMoveApp.controller('FoodController', function ($scope, $location, OrderService) {
    $scope.navigate = function (path) {
        $location.path(path);
    };

    $scope.goBack = function () {
        $location.path('/home');
    };
});

// ----- Select Restaurant Controller -----
askMoveApp.controller('SelectRestaurantController', function ($scope, $location, InventoryService, OrderService) {
    $scope.restaurants = [];
    $scope.loading = true;

    $scope.fetchRestaurants = function () {
        InventoryService.getRestaurants('Chengalpattu')
            .then(function (data) {
                $scope.restaurants = data;
            })
            .finally(function () {
                $scope.loading = false;
            });
    };

    $scope.fetchRestaurants();

    $scope.selectRestaurant = function (restaurant) {
        OrderService.setOrder({ restaurant: restaurant });
        $location.path('/select-food');
    };

    $scope.goBack = function () {
        $location.path('/food');
    };
});

// ----- Select Food Controller -----
askMoveApp.controller('SelectFoodController', function ($scope, $location, InventoryService, OrderService) {
    $scope.order = OrderService.getOrder();
    $scope.foods = [];
    $scope.loading = true;

    $scope.fetchFoods = function () {
        InventoryService.getProducts('Food', 'Chengalpattu')
            .then(function (data) {
                $scope.foods = data;
            })
            .finally(function () {
                $scope.loading = false;
            });
    };

    $scope.fetchFoods();

    $scope.addToCart = function (item) {
        OrderService.addItem(item);
    };

    $scope.selectFood = function (itemName) {
        // Logic for food-html grid selection
        $scope.addToCart({ name: itemName, price: 150, quantity: 1 });
    };

    $scope.proceedToMode = function () {
        $location.path('/select-mode');
    };

    $scope.goBack = function () {
        $location.path('/select-restaurant');
    };
});

// ----- Select Mode Controller -----
askMoveApp.controller('SelectModeController', function ($scope, $location, OrderService) {
    $scope.selectMode = function (mode) {
        OrderService.setOrder({ mode: mode });
        $location.path('/payment');
    };

    $scope.goBack = function () {
        $location.path('/select-food');
    };
});

// ----- Lookup Controller -----
askMoveApp.controller('LookupController', function ($scope, $location) {
    $scope.goBack = function () {
        $location.path('/home');
    };
});

// ----- Book Ticket Controller -----
askMoveApp.controller('BookTicketController', function ($scope, $location, InventoryService) {
    $scope.services = [];
    $scope.loading = false;
    $scope.currentType = 'Train';

    $scope.setTab = function (type) {
        $scope.currentType = type;
        $scope.fetchData();
    };

    $scope.fetchData = function () {
        $scope.loading = true;
        InventoryService.getTravelServices($scope.currentType)
            .then(function (data) {
                $scope.services = data;
            })
            .finally(function () {
                $scope.loading = false;
            });
    };

    $scope.fetchData();

    $scope.goBack = function () {
        $location.path('/home');
    };
});

// ----- Product Controller -----
askMoveApp.controller('ProductController', function ($scope, $location, InventoryService, OrderService) {
    $scope.products = [];
    $scope.loading = false;
    $scope.currentCategory = 'Food';

    $scope.setCategory = function (cat) {
        $scope.currentCategory = cat;
        $scope.fetchProducts();
    };

    $scope.fetchProducts = function () {
        $scope.loading = true;
        InventoryService.getProducts($scope.currentCategory, 'Chengalpattu')
            .then(function (data) {
                $scope.products = data;
            })
            .finally(function () {
                $scope.loading = false;
            });
    };

    $scope.fetchProducts();

    $scope.addToCart = function (item) {
        OrderService.addItem({
            name: item.name,
            price: item.price,
            quantity: 1
        });
        alert(item.name + ' added to cart!');
    };

    $scope.openReview = function () {
        $location.path('/payment');
    };

    $scope.goBack = function () {
        $location.path('/home');
    };
});

// ----- Payment Controller (Updated for Razorpay) -----
askMoveApp.controller('PaymentController', function ($scope, $location, PaymentService, OrderService) {
    $scope.order = OrderService.getOrder();
    $scope.paymentMethod = null;
    $scope.paymentSuccess = false;
    $scope.processing = false;

    // Set default values if order is empty
    if (!$scope.order.price) {
        $scope.order.price = 458;
        $scope.order.food = '2 Veg Soup, 1 Biriyani, 1 Coke';
        $scope.order.restaurant = 'ABC Restaurant';
    }

    $scope.selectPaymentMethod = function (method) {
        $scope.paymentMethod = method;
    };

    $scope.completePayment = function () {
        if (!$scope.paymentMethod) {
            alert('Please select a payment method');
            return;
        }

        $scope.processing = true;

        PaymentService.createOrder($scope.order.price * 100, 'INR')
            .then(function (orderData) {
                PaymentService.processPayment(
                    {
                        orderId: orderData.id,
                        amount: orderData.amount,
                        currency: orderData.currency,
                        description: 'Order from ' + ($scope.order.restaurant || 'Ask&Move')
                    },
                    function (result) {
                        $scope.processing = false;
                        $scope.paymentSuccess = true;
                        $scope.$apply();
                        setTimeout(function () {
                            OrderService.resetOrder();
                            $location.path('/order-details');
                            $scope.$apply();
                        }, 2000);
                    },
                    function (error) {
                        $scope.processing = false;
                        alert(error.message || 'Payment failed. Please try again.');
                        $scope.$apply();
                    }
                );
            })
            .catch(function (error) {
                $scope.processing = false;
                alert('Failed to initialize payment. Please try again.');
            });
    };

    $scope.goHome = function () {
        $location.path('/home');
    };

    $scope.goBack = function () {
        $location.path('/select-mode');
    };
});

// ----- Order Details Controller -----
askMoveApp.controller('OrderDetailsController', function ($scope, $location) {
    $scope.goHome = function () {
        $location.path('/home');
    };
});

// ----- SOS Controller -----
askMoveApp.controller('SOSController', function ($scope, $location, $http, UserService) {
    $scope.sosTriggered = false;
    $scope.loading = false;
    $scope.user = UserService.getCurrentUser() || { name: 'Demo User', id: 'A1@23' };

    $scope.triggerSOS = function () {
        $scope.loading = true;
        $http.post('http://127.0.0.1:5001/api/sos/trigger', {
            userId: $scope.user.id,
            location: 'Chengalpattu', // In real app, use navigator.geolocation
            emergencyPhone: '+919876543210'
        }).then(function (response) {
            if (response.data.success) {
                $scope.sosTriggered = true;
                alert('🚨 SOS ALERT SENT! Emergency contacts notified.');
            }
        }).catch(function (err) {
            alert('SOS Failed: ' + (err.data?.message || 'Connection Error'));
        }).finally(function () {
            $scope.loading = false;
        });
    };

    $scope.goBack = function () {
        $location.path('/home');
    };
});
