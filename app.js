const tokenKey = 'medix_token';
const profileKey = 'medix_profile';
const apiBase = '/api';

const getToken = () => localStorage.getItem(tokenKey);
const setToken = (token) => localStorage.setItem(tokenKey, token);
const removeToken = () => localStorage.removeItem(tokenKey);
const setProfile = (profile) => localStorage.setItem(profileKey, JSON.stringify(profile));
const getProfile = () => JSON.parse(localStorage.getItem(profileKey) || 'null');

const fetchWithAuth = async (url, options = {}) => {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${apiBase}${url}`, { ...options, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }
  return response.json();
};

const navigateToLogin = () => { window.location.href = 'login.html'; };
const protectPage = () => { if (!getToken()) navigateToLogin(); };

const showMessage = (containerId, message, error = false) => {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.textContent = message;
  el.style.color = error ? '#b91c1c' : '#064e3b';
};

const initAuthPages = () => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      try {
        const data = await fetchWithAuth('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        setToken(data.token);
        setProfile(data.clinic);
        window.location.href = 'dashboard.html';
      } catch (err) {
        showMessage('auth-error', err.message, true);
      }
    });
  }
  if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const clinic_name = document.getElementById('clinic_name').value;
      const owner_name = document.getElementById('owner_name').value;
      const email = document.getElementById('email').value;
      const phone = document.getElementById('phone').value;
      const password = document.getElementById('password').value;
      try {
        const data = await fetchWithAuth('/auth/register', { method: 'POST', body: JSON.stringify({ clinic_name, owner_name, email, phone, password }) });
        setToken(data.token);
        setProfile(data.clinic);
        window.location.href = 'dashboard.html';
      } catch (err) {
        showMessage('auth-error', err.message, true);
      }
    });
  }
};

const initNav = () => {
  const logoutBtn = document.getElementById('logout-button');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      removeToken();
      localStorage.removeItem(profileKey);
      navigateToLogin();
    });
  }
};

const attachClinicName = () => {
  const profile = getProfile();
  const el = document.getElementById('clinic-name');
  if (el && profile) el.textContent = profile.name;
};

const loadDashboard = async () => {
  try {
    protectPage();
    attachClinicName();
    const data = await fetchWithAuth('/dashboard');
    document.getElementById('total-revenue').textContent = `KES ${data.totalRevenue.toFixed(2)}`;
    document.getElementById('total-expenses').textContent = `KES ${data.totalExpenses.toFixed(2)}`;
    document.getElementById('total-drug-costs').textContent = `KES ${data.drugCosts.toFixed(2)}`;
    document.getElementById('net-profit').textContent = `KES ${data.netProfit.toFixed(2)}`;
    document.getElementById('pending-invoices').textContent = data.pendingInvoices;
    document.getElementById('success-rate').textContent = `${data.paymentSuccessRate}%`;
    document.getElementById('not-billed').textContent = data.notBilled;
    document.getElementById('undercharged').textContent = data.undercharged;
    document.getElementById('subscription-plan').textContent = data.subscription.plan;
    document.getElementById('subscription-status').textContent = data.subscription.status;
    document.getElementById('subscription-expires').textContent = new Date(data.subscription.expires_at).toLocaleDateString();
    const list = document.getElementById('alert-list');
    list.innerHTML = '';
    if (data.stockAlerts.OUT_OF_STOCK) list.innerHTML += `<li class="alert-out-of-stock">OUT OF STOCK: ${data.stockAlerts.OUT_OF_STOCK}</li>`;
    if (data.stockAlerts.LOW_STOCK) list.innerHTML += `<li class="alert-low-stock">LOW STOCK: ${data.stockAlerts.LOW_STOCK}</li>`;
    if (data.stockAlerts.OK) list.innerHTML += `<li class="alert-ok">OK: ${data.stockAlerts.OK}</li>`;
    const prompt = document.getElementById('subscription-prompt');
    if (data.subscription.status === 'expired') {
      prompt.innerHTML = '<strong>Your subscription has expired.</strong> Upgrade to keep your clinic active on Medix Cloud Pro.';
    } else if (data.subscription.plan === 'free_trial') {
      prompt.innerHTML = '<strong>Free trial active.</strong> Upgrade to basic or pro for advanced features.';
    } else {
      prompt.innerHTML = '<strong>Subscription active.</strong> You have full access to your clinic dashboard.';
    }
  } catch (err) {
    window.location.href = 'login.html';
  }
};

const renderDrugsTable = (drugs) => {
  const tbody = document.querySelector('#drugs-table tbody');
  const table = document.getElementById('drugs-table');
  const loading = document.getElementById('drugs-loading');
  if (!drugs.length) {
    loading.textContent = 'No drugs registered yet.';
    table.classList.add('hidden');
    return;
  }
  loading.classList.add('hidden');
  table.classList.remove('hidden');
  tbody.innerHTML = drugs.map(drug => `
    <tr>
      <td>${drug.drug_name}</td>
      <td>${drug.stock_in}</td>
      <td>${drug.stock_out}</td>
      <td>${drug.balance}</td>
      <td>${drug.cost_price}</td>
      <td>${drug.selling_price}</td>
      <td>${drug.alert_status}</td>
    </tr>
  `).join('');
};

const initDrugsPage = async () => {
  protectPage();
  attachClinicName();
  const drugForm = document.getElementById('drug-form');
  const loadDrugs = async () => {
    const drugs = await fetchWithAuth('/drugs');
    renderDrugsTable(drugs);
  };
  drugForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = {
      drug_name: document.getElementById('drug_name').value,
      stock_in: Number(document.getElementById('stock_in').value),
      stock_out: Number(document.getElementById('stock_out').value),
      cost_price: Number(document.getElementById('cost_price').value),
      selling_price: Number(document.getElementById('selling_price').value),
    };
    try {
      await fetchWithAuth('/drugs', { method: 'POST', body: JSON.stringify(values) });
      loadDrugs();
      drugForm.reset();
    } catch (err) {
      alert(err.message);
    }
  });
  loadDrugs();
};

const renderPatientsTable = (patients) => {
  const tbody = document.querySelector('#patients-table tbody');
  const table = document.getElementById('patients-table');
  const loading = document.getElementById('patients-loading');
  if (!patients.length) {
    loading.textContent = 'No patients registered yet.';
    table.classList.add('hidden');
    return;
  }
  loading.classList.add('hidden');
  table.classList.remove('hidden');
  tbody.innerHTML = patients.map(patient => `
    <tr>
      <td>${patient.name}</td>
      <td>${patient.age}</td>
      <td>${patient.gender}</td>
      <td>${patient.phone}</td>
    </tr>
  `).join('');
};

const initPatientsPage = async () => {
  protectPage();
  attachClinicName();
  const patientForm = document.getElementById('patient-form');
  const loadPatients = async () => {
    const patients = await fetchWithAuth('/patients');
    renderPatientsTable(patients);
  };
  patientForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = {
      name: document.getElementById('patient_name').value,
      age: Number(document.getElementById('patient_age').value),
      gender: document.getElementById('patient_gender').value,
      phone: document.getElementById('patient_phone').value,
    };
    try {
      await fetchWithAuth('/patients', { method: 'POST', body: JSON.stringify(values) });
      loadPatients();
      patientForm.reset();
    } catch (err) {
      alert(err.message);
    }
  });
  loadPatients();
};

const renderVisitsTable = (visits) => {
  const tbody = document.querySelector('#visits-table tbody');
  const table = document.getElementById('visits-table');
  const loading = document.getElementById('visits-loading');
  if (!visits.length) {
    loading.textContent = 'No visits recorded yet.';
    table.classList.add('hidden');
    return;
  }
  loading.classList.add('hidden');
  table.classList.remove('hidden');
  tbody.innerHTML = visits.map(visit => `
    <tr>
      <td>${visit.patient?.name || 'Unknown'}</td>
      <td>${visit.diagnosis}</td>
      <td>${visit.treatment}</td>
      <td>${visit.billing_amount}</td>
      <td>${visit.expected_amount}</td>
      <td>${visit.payment_status}</td>
    </tr>
  `).join('');
};

const initBillingPage = async () => {
  protectPage();
  attachClinicName();
  const form = document.getElementById('visit-form');
  const patientSelect = document.getElementById('visit_patient');
  const usageList = document.getElementById('drug-usage-list');
  const addUsageButton = document.getElementById('add-usage-button');

  const loadPatients = async () => {
    const patients = await fetchWithAuth('/patients');
    patientSelect.innerHTML = '<option value="">Select patient</option>' + patients.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
  };

  const loadVisits = async () => {
    const visits = await fetchWithAuth('/visits');
    renderVisitsTable(visits);
  };

  const renderDrugUsageFields = (count) => {
    const html = Array.from({ length: count }, (_, index) => `
      <div class="usage-row">
        <label>Drug ID<input type="number" name="drugId" required></label>
        <label>Quantity<input type="number" name="quantity" min="1" required></label>
      </div>
    `).join('');
    usageList.innerHTML = html;
  };

  addUsageButton.addEventListener('click', () => {
    const existing = usageList.querySelectorAll('.usage-row').length;
    renderDrugUsageFields(existing + 1);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const drugUsages = Array.from(usageList.querySelectorAll('.usage-row')).map(row => {
      return {
        drugId: Number(row.querySelector('[name="drugId"]').value),
        quantity: Number(row.querySelector('[name="quantity"]').value),
      };
    }).filter(item => item.drugId && item.quantity);

    const data = {
      patientId: Number(patientSelect.value),
      diagnosis: document.getElementById('visit_diagnosis').value,
      treatment: document.getElementById('visit_treatment').value,
      billing_amount: Number(document.getElementById('visit_amount').value),
      drugUsages,
    };
    try {
      await fetchWithAuth('/visits', { method: 'POST', body: JSON.stringify(data) });
      form.reset();
      usageList.innerHTML = '';
      loadVisits();
    } catch (err) {
      alert(err.message);
    }
  });

  await loadPatients();
  await loadVisits();
};

const initPaymentsPage = async () => {
  protectPage();
  attachClinicName();
  const stripeForm = document.getElementById('stripe-form');
  const mpesaForm = document.getElementById('mpesa-form');
  const stripeResult = document.getElementById('stripe-result');
  const mpesaResult = document.getElementById('mpesa-result');
  const stripeVisit = document.getElementById('stripe_visit');
  const mpesaVisit = document.getElementById('mpesa_visit');

  const loadVisits = async () => {
    const visits = await fetchWithAuth('/visits');
    const options = visits.map(v => `<option value="${v.id}">${v.patient?.name || 'Visit'} - ${v.diagnosis}</option>`).join('');
    stripeVisit.innerHTML = '<option value="">Select visit</option>' + options;
    mpesaVisit.innerHTML = '<option value="">Select visit</option>' + options;
  };

  stripeForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    stripeResult.textContent = 'Processing...';
    try {
      const response = await fetchWithAuth('/payment/stripe/create', {
        method: 'POST',
        body: JSON.stringify({
          visitId: Number(stripeVisit.value),
          amount: Number(document.getElementById('stripe_amount').value),
          currency: document.getElementById('stripe_currency').value,
        }),
      });
      stripeResult.textContent = response.message || 'Stripe payment created successfully';
    } catch (err) {
      stripeResult.textContent = err.message;
      stripeResult.style.color = '#b91c1c';
    }
  });

  mpesaForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    mpesaResult.textContent = 'Sending STK Push...';
    try {
      const response = await fetchWithAuth('/payment/mpesa/stkpush', {
        method: 'POST',
        body: JSON.stringify({
          visitId: Number(mpesaVisit.value),
          phone: document.getElementById('mpesa_phone').value,
          amount: Number(document.getElementById('mpesa_amount').value),
        }),
      });
      mpesaResult.textContent = response.customerMessage || 'STK Push requested successfully';
    } catch (err) {
      mpesaResult.textContent = err.message;
      mpesaResult.style.color = '#b91c1c';
    }
  });

  loadVisits();
};

const initSubscriptionPage = async () => {
  protectPage();
  attachClinicName();
  const planName = document.getElementById('plan-name');
  const planStatus = document.getElementById('plan-status');
  const planExpires = document.getElementById('plan-expires');
  const box = document.getElementById('upgrade-box');
  try {
    const data = await fetchWithAuth('/subscription/status');
    planName.textContent = data.subscription_plan;
    planStatus.textContent = data.subscription_status;
    planExpires.textContent = new Date(data.expires_at).toLocaleDateString();
    if (data.subscription_status === 'expired') {
      box.innerHTML = '<strong>Expired subscription.</strong> Contact support to renew your plan and restore full system access.';
    } else if (data.subscription_plan !== 'pro') {
      box.innerHTML = '<strong>Upgrade available.</strong> Move to Basic or Pro for better clinic analytics, billing automation, and full access.';
    } else {
      box.innerHTML = '<strong>Pro plan active.</strong> Your clinic has premium SaaS access.';
    }
  } catch (err) {
    planName.textContent = 'Error';
    planStatus.textContent = 'Unavailable';
    planExpires.textContent = 'N/A';
    box.textContent = err.message;
  }
};

const initPage = () => {
  initAuthPages();
  initNav();
  if (document.getElementById('dashboard-area')) loadDashboard();
  if (document.getElementById('drugs-table')) initDrugsPage();
  if (document.getElementById('patients-table')) initPatientsPage();
  if (document.getElementById('visit-form')) initBillingPage();
  if (document.getElementById('stripe-form')) initPaymentsPage();
  if (document.getElementById('plan-name')) initSubscriptionPage();
};

window.addEventListener('DOMContentLoaded', initPage);