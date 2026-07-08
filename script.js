const mockRides = [
  { id: 1, departure: 'Westlands', destination: 'CBD', rideType: 'Boda', requestType: 'Helmet', payment: 'MPesa', status: 'Pending' },
  { id: 2, departure: 'Kileleshwa', destination: 'Ngong Road', rideType: 'Premium', requestType: 'Extra luggage', payment: 'Card', status: 'Pending' },
  { id: 3, departure: 'Karen', destination: 'Langata', rideType: 'Boda', requestType: 'None', payment: 'Mpesa', status: 'approved' }
];

function showMessage(element, msg) {
  element.textContent = msg;
  element.style.display = 'block';
}

function saveUser(user) {
  localStorage.setItem('uberBodaUser', JSON.stringify(user));
}

function getUser() {
  return JSON.parse(localStorage.getItem('uberBodaUser') || 'null');
}

function initMap() {
  const mapElement = document.getElementById('liveMap');
  if (!mapElement || typeof window.L === 'undefined') {
    return;
  }

  const map = window.L.map('liveMap', { zoomControl: false }).setView([-1.2889, 36.8201], 13);
  window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  const pickup = window.L.latLng(-1.2864, 36.8172);
  const midPoint = window.L.latLng(-1.2884, 36.8196);
  const dropoff = window.L.latLng(-1.2921, 36.8219);
  const route = [pickup, midPoint, dropoff];

  window.L.polyline(route, { color: '#1f8f4f', weight: 6, opacity: 0.9, lineCap: 'round' }).addTo(map);

  window.L.circleMarker(pickup, { radius: 8, color: '#ffffff', weight: 3, fillColor: '#1f8f4f', fillOpacity: 1 }).addTo(map).bindPopup('Pickup: Westlands');
  window.L.circleMarker(dropoff, { radius: 8, color: '#ffffff', weight: 3, fillColor: '#135f38', fillOpacity: 1 }).addTo(map).bindPopup('Dropoff: CBD');

  const riderMarker = window.L.circleMarker(route[0], {
    radius: 10,
    color: '#ffffff',
    weight: 3,
    fillColor: '#f59e0b',
    fillOpacity: 1
  }).addTo(map).bindPopup('Rider is moving to your destination');

  map.fitBounds([pickup, dropoff], { padding: [30, 30] });

  let index = 1;
  setInterval(() => {
    const nextPoint = route[index % route.length];
    riderMarker.setLatLng(nextPoint);
    index = (index + 1) % route.length;
  }, 1400);
}

document.addEventListener('DOMContentLoaded', () => {
  initMap();
  const bookingForm = document.getElementById('bookingForm');
  const registerForm = document.getElementById('registerForm');
  const loginForm = document.getElementById('loginForm');
  const ridesList = document.getElementById('ridesList');
  const roleSelect = document.getElementById('role');
  const adminSecretGroup = document.getElementById('adminSecretGroup');
  const adminSecretInput = document.getElementById('adminSecret');

  const toggleAdminSecret = () => {
    if (adminSecretGroup && adminSecretInput) {
      adminSecretGroup.style.display = roleSelect && roleSelect.value === 'Admin' ? 'flex' : 'none';
    }
  };

  if (roleSelect) {
    roleSelect.addEventListener('change', toggleAdminSecret);
    toggleAdminSecret();
  }

  if (bookingForm) {
    bookingForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const message = document.getElementById('bookingMessage');
      const data = {
        departure: document.getElementById('departure').value,
        destination: document.getElementById('destination').value,
        rideType: document.getElementById('rideType').value,
        requestType: document.getElementById('requestType').value,
        payment: document.getElementById('paymentMethod').value,
      };
      if (!getUser()) {
        showMessage(message, 'Please register or login before booking.');
        window.location.href = 'register.html';
        return;
      }
      const ride = { id: Date.now(), ...data, status: 'Pending' };
      const pending = JSON.parse(localStorage.getItem('uberBodaRides') || '[]');
      pending.push(ride);
      localStorage.setItem('uberBodaRides', JSON.stringify(pending));
      showMessage(message, `Ride requested from ${data.departure} to ${data.destination}. Waiting for admin approval.`);
      bookingForm.reset();
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const role = document.getElementById('role').value;
      const providedSecret = document.getElementById('adminSecret')?.value || '';
      const registerMessage = document.getElementById('registerMessage');

      if (role === 'Admin' && providedSecret !== 'secret001') {
        showMessage(registerMessage, 'Admin registration denied. Enter the correct secret code.');
        return;
      }

      const user = {
        name: document.getElementById('fullName').value,
        email: document.getElementById('email').value,
        role
      };
      saveUser(user);
      showMessage(registerMessage, 'Registration successful. You can now login and book rides.');
      setTimeout(() => {
        window.location.href = user.role === 'Admin' ? 'admin.html' : 'login.html';
      }, 700);
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      const user = getUser();
      if (user && user.email === email && password) {
        showMessage(document.getElementById('loginMessage'), 'Login successful.');
        setTimeout(() => {
          window.location.href = user.role === 'Admin' ? 'admin.html' : 'index.html';
        }, 700);
      } else {
        showMessage(document.getElementById('loginMessage'), 'Use the registered email and password to continue.');
      }
    });
  }

  if (ridesList) {
    const rides = JSON.parse(localStorage.getItem('uberBodaRides') || '[]');
    const allRides = rides.length ? rides : mockRides;
    ridesList.innerHTML = allRides.map((ride) => `
      <article class="ride-item">
        <h3>${ride.departure} → ${ride.destination}</h3>
        <p><strong>Type:</strong> ${ride.rideType}</p>
        <p><strong>Request:</strong> ${ride.requestType}</p>
        <p><strong>Payment:</strong> ${ride.payment}</p>
        <p><strong>Status:</strong> ${ride.status}</p>
        <button class="btn btn-primary" onclick="approveRide(${ride.id})">Approve</button>
      </article>
    `).join('');
  }
});

window.approveRide = function (id) {
  const rides = JSON.parse(localStorage.getItem('uberBodaRides') || '[]');
  const updated = rides.map((ride) => ride.id === id ? { ...ride, status: 'Approved' } : ride);
  localStorage.setItem('uberBodaRides', JSON.stringify(updated));
  window.location.reload();
};
