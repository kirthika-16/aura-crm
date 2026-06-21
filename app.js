// AuraCRM Core Engine & Application Logic

// ==========================================
// 1. DATABASE SEEDING & LOCAL STORAGE
// ==========================================
const DEFAULT_USERS = [
  { id: "u-1", email: "admin@auracrm.com", password_hash: "admin123", role: "admin", is_premium: true, name: "Alexander Pierce" },
  { id: "u-2", email: "user@auracrm.com", password_hash: "user123", role: "user", is_premium: false, name: "Jane Doe" }
];

const DEFAULT_CONTACTS = [
  { id: "c-1", first_name: "Sarah", last_name: "Connor", email: "sarah@skynet.com", phone: "+1 (555) 0199", assigned_user_id: "u-2" },
  { id: "c-2", first_name: "John", last_name: "Connor", email: "john@resistance.net", phone: "+1 (555) 0200", assigned_user_id: "u-1" },
  { id: "c-3", first_name: "Miles", last_name: "Dyson", email: "miles@cyberdyne.com", phone: "+1 (555) 0300", assigned_user_id: "u-2" },
  { id: "c-4", first_name: "Marcus", last_name: "Wright", email: "marcus@projectangel.org", phone: "+1 (555) 0450", assigned_user_id: "u-1" }
];

const DEFAULT_DEALS = [
  { id: "d-1", title: "Skynet Security Audit", value: 250000, stage: "negotiation", contact_id: "c-1", assigned_user_id: "u-2" },
  { id: "d-2", title: "Resistance Supplies Logistics", value: 85000, stage: "proposal", contact_id: "c-2", assigned_user_id: "u-1" },
  { id: "d-3", title: "Neural Net Processor Patent", value: 1200000, stage: "closed_won", contact_id: "c-3", assigned_user_id: "u-2" },
  { id: "d-4", title: "Cyberdyne Hardware Surplus", value: 15000, stage: "closed_lost", contact_id: "c-3", assigned_user_id: "u-1" },
  { id: "d-5", title: "T-800 Maintenance Lifecycle", value: 65000, stage: "lead", contact_id: "c-1", assigned_user_id: "u-2" }
];

function initDatabase() {
  if (!localStorage.getItem("crm_users")) {
    localStorage.setItem("crm_users", JSON.stringify(DEFAULT_USERS));
  }
  if (!localStorage.getItem("crm_contacts")) {
    localStorage.setItem("crm_contacts", JSON.stringify(DEFAULT_CONTACTS));
  }
  if (!localStorage.getItem("crm_deals")) {
    localStorage.setItem("crm_deals", JSON.stringify(DEFAULT_DEALS));
  }
}

// Read database states
const db = {
  getUsers: () => JSON.parse(localStorage.getItem("crm_users") || "[]"),
  getContacts: () => JSON.parse(localStorage.getItem("crm_contacts") || "[]"),
  getDeals: () => JSON.parse(localStorage.getItem("crm_deals") || "[]"),
  saveUsers: (data) => localStorage.setItem("crm_users", JSON.stringify(data)),
  saveContacts: (data) => localStorage.setItem("crm_contacts", JSON.stringify(data)),
  saveDeals: (data) => localStorage.setItem("crm_deals", JSON.stringify(data))
};

// ==========================================
// 2. SIMULATED API LAYER (REST Wrapper)
// ==========================================
const mockFetch = (method, path, body = null, currentUser = null) => {
  return new Promise((resolve, reject) => {
    // 300ms delay to simulate network latency, show loaders/skeleton states
    setTimeout(() => {
      // 2.1 Login API
      if (method === "POST" && path === "/api/users/login") {
        const users = db.getUsers();
        const user = users.find(u => u.email === body.email && u.password_hash === body.password);
        if (user) {
          resolve({
            status: 200,
            data: { token: `jwt-mock-token-${user.id}`, role: user.role, is_premium: user.is_premium, name: user.name, email: user.email, id: user.id }
          });
        } else {
          reject({ status: 401, message: "Invalid email or password" });
        }
        return;
      }

      // Beyond login, require user auth
      if (!currentUser) {
        reject({ status: 401, message: "Unauthorized. Please log in." });
        return;
      }

      // Helper to check user visibility permissions
      const isUserAdmin = currentUser.role === "admin";

      // 2.2 Contacts API List
      if (method === "GET" && path === "/api/contacts/list") {
        const allContacts = db.getContacts();
        const filtered = isUserAdmin ? allContacts : allContacts.filter(c => c.assigned_user_id === currentUser.id);
        resolve({ status: 200, data: { contacts: filtered } });
        return;
      }

      // 2.3 Contact Create API
      if (method === "POST" && path === "/api/contacts/create") {
        const contacts = db.getContacts();
        const newContact = {
          id: `c-${Date.now()}`,
          first_name: body.first_name,
          last_name: body.last_name,
          email: body.email || "",
          phone: body.phone || "",
          assigned_user_id: body.assigned_user_id || currentUser.id
        };
        contacts.push(newContact);
        db.saveContacts(contacts);
        resolve({ status: 201, data: newContact });
        return;
      }

      // 2.4 Deals API List
      if (method === "GET" && path === "/api/deals/list") {
        const allDeals = db.getDeals();
        const filtered = isUserAdmin ? allDeals : allDeals.filter(d => d.assigned_user_id === currentUser.id);
        resolve({ status: 200, data: { deals: filtered } });
        return;
      }

      // 2.5 Deal Create API
      if (method === "POST" && path === "/api/deals/create") {
        const deals = db.getDeals();
        const newDeal = {
          id: `d-${Date.now()}`,
          title: body.title,
          value: parseFloat(body.value) || 0,
          stage: body.stage || "lead",
          contact_id: body.contact_id,
          assigned_user_id: body.assigned_user_id || currentUser.id
        };
        deals.push(newDeal);
        db.saveDeals(deals);
        resolve({ status: 201, data: newDeal });
        return;
      }

      // 2.6 Deal Update Stage API
      if (method === "PATCH" && path === "/api/deals/update-stage") {
        const deals = db.getDeals();
        const dealIndex = deals.findIndex(d => d.id === body.id);
        if (dealIndex !== -1) {
          // Check ownership check if user
          if (!isUserAdmin && deals[dealIndex].assigned_user_id !== currentUser.id) {
            reject({ status: 403, message: "Forbidden: You do not own this deal." });
            return;
          }
          deals[dealIndex].stage = body.stage;
          db.saveDeals(deals);
          resolve({ status: 200, data: deals[dealIndex] });
        } else {
          reject({ status: 404, message: "Deal not found" });
        }
        return;
      }

      // 2.7 General Analytics Summary API
      if (method === "GET" && path === "/api/analytics/summary") {
        const allDeals = db.getDeals();
        const allContacts = db.getContacts();
        
        const filteredDeals = isUserAdmin ? allDeals : allDeals.filter(d => d.assigned_user_id === currentUser.id);
        const filteredContacts = isUserAdmin ? allContacts : allContacts.filter(c => c.assigned_user_id === currentUser.id);

        const totalValue = filteredDeals
          .filter(d => d.stage !== "closed_lost")
          .reduce((sum, d) => sum + d.value, 0);

        const stageCounts = { lead: 0, proposal: 0, negotiation: 0, closed_won: 0, closed_lost: 0 };
        filteredDeals.forEach(d => {
          if (stageCounts[d.stage] !== undefined) stageCounts[d.stage]++;
        });

        resolve({
          status: 200,
          data: {
            total_contacts: filteredContacts.length,
            total_deals_value: totalValue,
            deals_by_stage: stageCounts
          }
        });
        return;
      }

      // 2.8 Premium Gated Forecast Analytics API
      if (method === "GET" && path === "/api/analytics/premium") {
        if (!currentUser.is_premium) {
          reject({ status: 403, message: "Premium Gated: Upgrade required to view advanced forecasting." });
          return;
        }

        const allDeals = db.getDeals();
        const filteredDeals = isUserAdmin ? allDeals : allDeals.filter(d => d.assigned_user_id === currentUser.id);

        // Weighted Pipeline Forecast: Lead (10%), Proposal (30%), Negotiation (60%), Closed Won (100%), Closed Lost (0%)
        const weights = { lead: 0.1, proposal: 0.3, negotiation: 0.6, closed_won: 1.0, closed_lost: 0.0 };
        let predictedRevenue = 0;
        
        filteredDeals.forEach(d => {
          const w = weights[d.stage] || 0;
          predictedRevenue += d.value * w;
        });

        resolve({
          status: 200,
          data: {
            predicted_revenue: predictedRevenue,
            conversion_rates: {
              lead_to_proposal: 78,
              proposal_to_nego: 45,
              nego_to_won: 62
            }
          }
        });
        return;
      }

      reject({ status: 404, message: "API endpoint not found" });
    }, 300);
  });
};

// ==========================================
// 3. CORE FRONTEND STATE & SPA ROUTER
// ==========================================
let currentUser = JSON.parse(sessionStorage.getItem("aura_session") || "null");

const routes = {
  "/login": renderLogin,
  "/dashboard": renderDashboard,
  "/contacts": renderContacts,
  "/deals": renderDeals,
  "/premium-analytics": renderPremiumAnalytics
};

function navigate(path) {
  // Authentication Guard Check
  if (path !== "/login" && !currentUser) {
    sessionStorage.removeItem("aura_session");
    window.location.hash = "#/login";
    return;
  }
  if (path === "/login" && currentUser) {
    window.location.hash = "#/dashboard";
    return;
  }

  // Handle locking check for routing
  if (path === "/premium-analytics" && currentUser && !currentUser.is_premium) {
    // We let them load the page to see the lock screen/upgrade button!
  }

  window.location.hash = `#${path}`;
  renderCurrentRoute();
}

function renderCurrentRoute() {
  const hash = window.location.hash || "#/login";
  const path = hash.replace("#", "");
  
  const viewFn = routes[path] || renderLogin;
  
  const container = document.getElementById("view-container");
  
  if (path === "/login") {
    container.innerHTML = viewFn();
    bindLoginEvents();
  } else {
    // Wrap page inside Sidebar Layout
    container.innerHTML = `
      <div id="app-layout">
        ${renderSidebar(path)}
        <main class="main-content">
          <div id="page-content-view" class="fade-in">
            <div class="spinner-container"><div class="spinner"></div></div>
          </div>
        </main>
      </div>
    `;
    
    // Execute view logic which writes page content into #page-content-view
    viewFn();
  }
}

// Window Navigation Hook
window.addEventListener("hashchange", renderCurrentRoute);

// Toast Alerts
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerText = message;
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(20px)";
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}

// Global modal triggers
function openModal(title, bodyHtml) {
  const overlay = document.getElementById("global-modal");
  document.getElementById("modal-title").innerText = title;
  document.getElementById("modal-body").innerHTML = bodyHtml;
  overlay.classList.add("active");
}

function closeModal() {
  document.getElementById("global-modal").classList.remove("active");
}

// ==========================================
// 4. COMMON COMPONENTS - SIDEBAR
// ==========================================
function renderSidebar(currentPath) {
  const userName = currentUser ? currentUser.name : "CRM User";
  const userRole = currentUser ? currentUser.role : "user";
  const premiumStatus = currentUser && currentUser.is_premium ? "premium" : "";
  const premiumLabel = currentUser && currentUser.is_premium ? "Pro Plan" : "Free Tier";

  return `
    <aside class="sidebar">
      <div class="logo-container">
        <div class="logo-icon">A</div>
        <div class="logo-text">AuraCRM</div>
      </div>
      
      <ul class="nav-links">
        <li class="nav-item ${currentPath === "/dashboard" ? "active" : ""}">
          <a href="#/dashboard" onclick="navigate('/dashboard')">
            <span style="font-size: 1.15rem; margin-top: -2px;">📊</span> Dashboard
          </a>
        </li>
        <li class="nav-item ${currentPath === "/contacts" ? "active" : ""}">
          <a href="#/contacts" onclick="navigate('/contacts')">
            <span style="font-size: 1.15rem; margin-top: -2px;">👤</span> Contacts
          </a>
        </li>
        <li class="nav-item ${currentPath === "/deals" ? "active" : ""}">
          <a href="#/deals" onclick="navigate('/deals')">
            <span style="font-size: 1.15rem; margin-top: -2px;">💼</span> Deals Kanban
          </a>
        </li>
        <li class="nav-item ${currentPath === "/premium-analytics" ? "active" : ""} ${!currentUser.is_premium ? "locked" : ""}">
          <a href="#/premium-analytics" onclick="navigate('/premium-analytics')">
            <span style="font-size: 1.15rem; margin-top: -2px;">🚀</span> Forecasting ${!currentUser.is_premium ? "🔒" : ""}
          </a>
        </li>
      </ul>
      
      <div class="user-profile-section">
        <div class="user-info">
          <div class="avatar">${userName.charAt(0)}</div>
          <div class="user-meta">
            <span class="user-name">${userName}</span>
            <span class="user-role-badge ${premiumStatus}">${userRole.toUpperCase()} • ${premiumLabel}</span>
          </div>
        </div>
        <button class="btn btn-secondary" onclick="logout()" style="width: 100%; justify-content: center; padding: 8px 12px; font-size: 0.85rem;">
          🚪 Log Out
        </button>
      </div>
    </aside>
  `;
}

function logout() {
  sessionStorage.removeItem("aura_session");
  currentUser = null;
  showToast("Logged out successfully", "info");
  window.location.hash = "#/login";
}

// ==========================================
// 5. VIEW RENDERERS
// ==========================================

// 5.1 LOGIN VIEW
function renderLogin() {
  return `
    <div class="login-container">
      <div class="login-card fade-in">
        <h2>AuraCRM Login</h2>
        <p>Access your next-generation customer analytics pipeline</p>
        
        <form id="login-form">
          <div class="form-group">
            <label for="login-email">Email Address</label>
            <input type="email" id="login-email" class="input-control" required placeholder="name@auracrm.com">
          </div>
          <div class="form-group">
            <label for="login-password">Password</label>
            <input type="password" id="login-password" class="input-control" required placeholder="••••••••">
          </div>
          
          <button type="submit" class="btn btn-primary" style="width: 100%; justify-content: center; padding: 12px; margin-top: 10px;">
            Sign In Securely
          </button>
        </form>
        
        <div style="margin-top: 30px; border-top: 1px solid var(--card-border); padding-top: 20px;">
          <p style="font-size: 0.85rem; margin-bottom: 12px; color: var(--text-muted);">Quick Sign In (Developer Simulator)</p>
          <div style="display: flex; gap: 10px; justify-content: center;">
            <button class="btn btn-secondary" style="font-size: 0.8rem; padding: 8px 12px;" onclick="simulateQuickLogin('user')">
              User (Free)
            </button>
            <button class="btn btn-primary" style="font-size: 0.8rem; padding: 8px 12px; background: var(--accent-gradient);" onclick="simulateQuickLogin('admin')">
              Admin (Premium)
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindLoginEvents() {
  const form = document.getElementById("login-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    try {
      const response = await mockFetch("POST", "/api/users/login", { email, password });
      currentUser = response.data;
      sessionStorage.setItem("aura_session", JSON.stringify(currentUser));
      showToast(`Welcome back, ${currentUser.name}!`, "success");
      navigate("/dashboard");
    } catch (err) {
      showToast(err.message || "Login failed", "danger");
    }
  });
}

window.simulateQuickLogin = function(role) {
  const email = role === "admin" ? "admin@auracrm.com" : "user@auracrm.com";
  const password = role === "admin" ? "admin123" : "user123";
  
  const emailInput = document.getElementById("login-email");
  const passInput = document.getElementById("login-password");
  
  if (emailInput && passInput) {
    emailInput.value = email;
    passInput.value = password;
    document.getElementById("login-form").dispatchEvent(new Event("submit"));
  }
};

// 5.2 DASHBOARD VIEW
async function renderDashboard() {
  const content = document.getElementById("page-content-view");
  if (!content) return;

  try {
    const response = await mockFetch("GET", "/api/analytics/summary", null, currentUser);
    const data = response.data;

    content.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Executive Dashboard</h1>
          <p>Real-time pipeline value and conversion metrics overview.</p>
        </div>
      </div>

      <div class="grid-stats">
        <div class="card stat-card">
          <div class="stat-icon blue">👤</div>
          <div>
            <div class="stat-label">Total Contacts</div>
            <div class="stat-value">${data.total_contacts}</div>
          </div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon green">💰</div>
          <div>
            <div class="stat-label">Active Pipeline</div>
            <div class="stat-value">$${data.total_deals_value.toLocaleString()}</div>
          </div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon purple">🏆</div>
          <div>
            <div class="stat-label">Deals Closed Won</div>
            <div class="stat-value">${data.deals_by_stage.closed_won}</div>
          </div>
        </div>
      </div>

      <div class="dashboard-grid">
        <div class="card" style="min-height: 320px;">
          <h3 style="margin-bottom: 20px; font-size: 1.1rem;">Pipeline Value Distribution</h3>
          <div id="chart-fallback-container" style="position: relative; width:100%; height:260px;">
            <canvas id="pipelineChart"></canvas>
          </div>
        </div>
        
        <div class="card" style="display: flex; flex-direction: column; justify-content: space-between;">
          <div>
            <h3 style="margin-bottom: 12px; font-size: 1.1rem;">System Health</h3>
            <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 24px;">All mock systems operating within nominal parameters.</p>
          </div>
          <div style="border-top: 1px solid var(--card-border); padding-top: 20px;">
            <div class="flex-between" style="margin-bottom: 8px; font-size: 0.85rem;">
              <span>API Gateway Connection</span>
              <span class="text-success" style="font-weight:600;">ACTIVE</span>
            </div>
            <div class="flex-between" style="margin-bottom: 8px; font-size: 0.85rem;">
              <span>Local Database Engine</span>
              <span class="text-success" style="font-weight:600;">100% HEALTHY</span>
            </div>
            <div class="flex-between" style="font-size: 0.85rem;">
              <span>Session Authorization</span>
              <span style="color: var(--accent-secondary); font-weight:600;">SECURED</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // Render Canvas chart
    setTimeout(() => {
      renderDashboardChart(data.deals_by_stage);
    }, 100);

  } catch (err) {
    showToast(err.message || "Failed to load summary analytics", "danger");
  }
}

function renderDashboardChart(stageCounts) {
  const canvas = document.getElementById("pipelineChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  
  // High-performance fallback SVG renderer in case CDN script isn't finished loading
  if (typeof Chart === "undefined") {
    console.warn("Chart.js not loaded yet. Rendering SVG fallback graph.");
    const container = document.getElementById("chart-fallback-container");
    const stages = Object.keys(stageCounts);
    const values = Object.values(stageCounts);
    const maxVal = Math.max(...values, 1);
    
    let barsHtml = `<div style="display:flex; justify-content:space-around; align-items:flex-end; height:100%; padding-top:20px;">`;
    stages.forEach((stage, idx) => {
      const heightPercent = (values[idx] / maxVal) * 80;
      barsHtml += `
        <div style="display:flex; flex-direction:column; align-items:center; width: 60px;">
          <div style="color: var(--text-primary); font-size:0.8rem; font-weight:bold; margin-bottom:4px;">${values[idx]}</div>
          <div style="width:100%; height:${heightPercent}%; background:var(--accent-gradient); border-radius: 4px 4px 0 0; min-height: 4px; box-shadow: 0 0 10px rgba(99, 102, 241, 0.3);"></div>
          <div style="color: var(--text-secondary); font-size:0.75rem; text-transform:capitalize; margin-top:8px; width:100%; text-align:center; overflow:hidden; text-overflow:ellipsis;">${stage}</div>
        </div>
      `;
    });
    barsHtml += `</div>`;
    container.innerHTML = barsHtml;
    return;
  }

  // Create standard beautiful Chart.js chart
  new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["Lead", "Proposal", "Negotiation", "Closed Won", "Closed Lost"],
      datasets: [{
        label: "Deals Count",
        data: [
          stageCounts.lead,
          stageCounts.proposal,
          stageCounts.negotiation,
          stageCounts.closed_won,
          stageCounts.closed_lost
        ],
        backgroundColor: [
          "rgba(99, 102, 241, 0.65)",
          "rgba(168, 85, 247, 0.65)",
          "rgba(245, 158, 11, 0.65)",
          "rgba(16, 185, 129, 0.65)",
          "rgba(239, 68, 68, 0.65)"
        ],
        borderColor: [
          "#6366f1",
          "#a855f7",
          "#f59e0b",
          "#10b981",
          "#ef4444"
        ],
        borderWidth: 1.5,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          grid: { color: "rgba(255, 255, 255, 0.05)" },
          ticks: { color: "#9ca3af", font: { family: "Inter" } }
        },
        x: {
          grid: { display: false },
          ticks: { color: "#9ca3af", font: { family: "Inter" } }
        }
      }
    }
  });
}

// 5.3 CONTACTS VIEW
async function renderContacts() {
  const content = document.getElementById("page-content-view");
  if (!content) return;

  try {
    const response = await mockFetch("GET", "/api/contacts/list", null, currentUser);
    const contacts = response.data.contacts;
    const users = db.getUsers();

    let tableRows = "";
    if (contacts.length === 0) {
      tableRows = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">No contacts assigned or matches found.</td></tr>`;
    } else {
      contacts.forEach(contact => {
        const assignedUser = users.find(u => u.id === contact.assigned_user_id);
        const assignedName = assignedUser ? assignedUser.name : "Unassigned";
        
        tableRows += `
          <tr>
            <td style="font-weight: 600;">${contact.first_name} ${contact.last_name}</td>
            <td>${contact.email || '<span style="color:var(--text-muted)">-</span>'}</td>
            <td>${contact.phone || '<span style="color:var(--text-muted)">-</span>'}</td>
            <td>
              <span class="user-role-badge" style="background: rgba(99, 102, 241, 0.1); color: var(--accent-primary); border: 1px solid rgba(99, 102, 241, 0.2);">
                👤 ${assignedName}
              </span>
            </td>
            <td>
              <button class="btn btn-secondary" style="font-size:0.75rem; padding: 4px 8px;" onclick="viewContactDetails('${contact.id}')">Details</button>
            </td>
          </tr>
        `;
      });
    }

    content.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Client Contacts</h1>
          <p>Manage and log relationships with leads and business partners.</p>
        </div>
        <button class="btn btn-primary" onclick="triggerCreateContactModal()">➕ Add Contact</button>
      </div>

      <div class="card table-container">
        <table class="crm-table">
          <thead>
            <tr>
              <th>Contact Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Owner Assignment</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </div>
    `;

  } catch (err) {
    showToast(err.message || "Failed to retrieve contacts list", "danger");
  }
}

window.triggerCreateContactModal = function() {
  const users = db.getUsers();
  
  // Admin can assign to anyone, regular user can only assign to themselves
  const canAssignAny = currentUser.role === "admin";
  let assigneeOptions = "";
  users.forEach(u => {
    if (canAssignAny || u.id === currentUser.id) {
      assigneeOptions += `<option value="${u.id}" ${u.id === currentUser.id ? 'selected' : ''}>${u.name}</option>`;
    }
  });

  const bodyHtml = `
    <form id="modal-create-contact-form" onsubmit="handleCreateContactSubmit(event)">
      <div class="form-group">
        <label>First Name *</label>
        <input type="text" id="m-first-name" class="input-control" required placeholder="John">
      </div>
      <div class="form-group">
        <label>Last Name *</label>
        <input type="text" id="m-last-name" class="input-control" required placeholder="Connor">
      </div>
      <div class="form-group">
        <label>Email Address</label>
        <input type="email" id="m-email" class="input-control" placeholder="john@connor.org">
      </div>
      <div class="form-group">
        <label>Phone Number</label>
        <input type="text" id="m-phone" class="input-control" placeholder="+1 (555) 0200">
      </div>
      <div class="form-group">
        <label>Assign Owner *</label>
        <select id="m-assignee" class="input-control">
          ${assigneeOptions}
        </select>
      </div>
      <div class="flex-gap-8" style="justify-content: flex-end; margin-top:20px;">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Create Contact</button>
      </div>
    </form>
  `;
  openModal("Add New Contact", bodyHtml);
};

window.handleCreateContactSubmit = async function(e) {
  e.preventDefault();
  const first_name = document.getElementById("m-first-name").value;
  const last_name = document.getElementById("m-last-name").value;
  const email = document.getElementById("m-email").value;
  const phone = document.getElementById("m-phone").value;
  const assigned_user_id = document.getElementById("m-assignee").value;

  try {
    await mockFetch("POST", "/api/contacts/create", { first_name, last_name, email, phone, assigned_user_id }, currentUser);
    showToast("Contact created successfully", "success");
    closeModal();
    renderContacts();
  } catch (err) {
    showToast(err.message || "Failed to create contact", "danger");
  }
};

window.viewContactDetails = function(id) {
  const contact = db.getContacts().find(c => c.id === id);
  if (!contact) return;

  const users = db.getUsers();
  const owner = users.find(u => u.id === contact.assigned_user_id);
  const ownerName = owner ? owner.name : "Unassigned";

  // Get deals connected to contact
  const deals = db.getDeals().filter(d => d.contact_id === id);
  let dealsHtml = "";
  if (deals.length === 0) {
    dealsHtml = `<p style="color:var(--text-muted); font-size:0.85rem;">No active deals linked to this contact.</p>`;
  } else {
    deals.forEach(d => {
      dealsHtml += `
        <div style="background:rgba(255,255,255,0.02); padding: 10px 14px; border: 1px solid var(--card-border); border-radius: 8px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-weight:600; font-size:0.85rem;">${d.title}</div>
            <div style="font-size:0.75rem; text-transform:capitalize; color:var(--text-muted);">${d.stage.replace('_', ' ')}</div>
          </div>
          <div style="font-weight:bold; color:var(--accent-primary);">$${d.value.toLocaleString()}</div>
        </div>
      `;
    });
  }

  const bodyHtml = `
    <div style="display:flex; flex-direction:column; gap:16px;">
      <div>
        <div style="font-size:0.8rem; color:var(--text-muted); text-transform:uppercase; font-weight:bold; margin-bottom:2px;">Contact Detail</div>
        <h2 style="font-size:1.8rem; font-weight:800;">${contact.first_name} ${contact.last_name}</h2>
      </div>
      
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
        <div>
          <div style="font-size:0.75rem; color:var(--text-secondary); font-weight:bold;">Email</div>
          <div style="font-size:0.9rem;">${contact.email || '-'}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-secondary); font-weight:bold;">Phone</div>
          <div style="font-size:0.9rem;">${contact.phone || '-'}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-secondary); font-weight:bold;">Account Owner</div>
          <div style="font-size:0.9rem; color:var(--accent-primary);">👤 ${ownerName}</div>
        </div>
      </div>

      <div style="border-top:1px solid var(--card-border); padding-top:16px; margin-top:8px;">
        <h4 style="margin-bottom:12px; font-size:1rem;">Associated CRM Deals</h4>
        ${dealsHtml}
      </div>

      <div style="justify-content: flex-end; display:flex; margin-top:10px;">
        <button class="btn btn-primary" onclick="closeModal()">Done</button>
      </div>
    </div>
  `;
  openModal("Contact Inspection Profile", bodyHtml);
};

// 5.4 DEALS KANBAN VIEW
async function renderDeals() {
  const content = document.getElementById("page-content-view");
  if (!content) return;

  try {
    const dealsResponse = await mockFetch("GET", "/api/deals/list", null, currentUser);
    const deals = dealsResponse.data.deals;
    
    const contactsResponse = await mockFetch("GET", "/api/contacts/list", null, currentUser);
    const contacts = contactsResponse.data.contacts;

    const stages = [
      { id: "lead", name: "Leads" },
      { id: "proposal", name: "Proposals" },
      { id: "negotiation", name: "Negotiation" },
      { id: "closed_won", name: "Closed Won" },
      { id: "closed_lost", name: "Closed Lost" }
    ];

    let kanbanColumnsHtml = "";
    
    stages.forEach(stage => {
      const stageDeals = deals.filter(d => d.stage === stage.id);
      let cardsHtml = "";
      
      stageDeals.forEach(deal => {
        const contact = contacts.find(c => c.id === deal.contact_id);
        const contactName = contact ? `${contact.first_name} ${contact.last_name}` : "Unknown Contact";

        cardsHtml += `
          <div class="deal-card" 
               draggable="true" 
               ondragstart="handleDealDragStart(event, '${deal.id}')"
               id="deal-card-${deal.id}">
            <div class="deal-card-title">${deal.title}</div>
            <div class="deal-card-value">$${deal.value.toLocaleString()}</div>
            <div class="deal-card-footer">
              <span class="deal-card-contact" title="${contactName}">👤 ${contactName}</span>
              <button class="btn btn-secondary" style="font-size:0.65rem; padding: 2px 4px;" onclick="viewDealDetails('${deal.id}')">Info</button>
            </div>
          </div>
        `;
      });

      kanbanColumnsHtml += `
        <div class="kanban-column">
          <div class="kanban-column-header">
            <span class="column-title">${stage.name}</span>
            <span class="column-badge">${stageDeals.length}</span>
          </div>
          <div class="kanban-cards" 
               ondragover="handleDealDragOver(event)" 
               ondragenter="handleDealDragEnter(event)"
               ondragleave="handleDealDragLeave(event)"
               ondrop="handleDealDrop(event, '${stage.id}')"
               data-stage="${stage.id}">
            ${cardsHtml}
          </div>
        </div>
      `;
    });

    content.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Pipeline Deals Kanban</h1>
          <p>Drag deals across stages to advance deal status updates.</p>
        </div>
        <button class="btn btn-primary" onclick="triggerCreateDealModal()">💼 Add Deal</button>
      </div>

      <div class="kanban-board">
        ${kanbanColumnsHtml}
      </div>
    `;

  } catch (err) {
    showToast(err.message || "Failed to load deals board", "danger");
  }
}

// Drag & Drop Handlers
let draggedDealId = null;

window.handleDealDragStart = function(e, dealId) {
  draggedDealId = dealId;
  e.dataTransfer.setData("text/plain", dealId);
  e.dataTransfer.effectAllowed = "move";
};

window.handleDealDragOver = function(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
};

window.handleDealDragEnter = function(e) {
  e.currentTarget.classList.add("drag-over");
};

window.handleDealDragLeave = function(e) {
  e.currentTarget.classList.remove("drag-over");
};

window.handleDealDrop = async function(e, stageId) {
  e.preventDefault();
  e.currentTarget.classList.remove("drag-over");
  
  const dealId = draggedDealId || e.dataTransfer.getData("text/plain");
  if (!dealId) return;

  try {
    await mockFetch("PATCH", "/api/deals/update-stage", { id: dealId, stage: stageId }, currentUser);
    showToast("Deal stage updated successfully", "success");
    renderDeals();
  } catch (err) {
    showToast(err.message || "Failed to update deal stage", "danger");
  } finally {
    draggedDealId = null;
  }
};

window.triggerCreateDealModal = async function() {
  try {
    const response = await mockFetch("GET", "/api/contacts/list", null, currentUser);
    const contacts = response.data.contacts;
    
    if (contacts.length === 0) {
      showToast("Create a contact first before registering a deal.", "warning");
      return;
    }

    let contactOptions = "";
    contacts.forEach(c => {
      contactOptions += `<option value="${c.id}">${c.first_name} ${c.last_name}</option>`;
    });

    const users = db.getUsers();
    const canAssignAny = currentUser.role === "admin";
    let assigneeOptions = "";
    users.forEach(u => {
      if (canAssignAny || u.id === currentUser.id) {
        assigneeOptions += `<option value="${u.id}" ${u.id === currentUser.id ? 'selected' : ''}>${u.name}</option>`;
      }
    });

    const bodyHtml = `
      <form id="modal-create-deal-form" onsubmit="handleCreateDealSubmit(event)">
        <div class="form-group">
          <label>Deal Title *</label>
          <input type="text" id="d-title" class="input-control" required placeholder="Server Contract Integration">
        </div>
        <div class="form-group">
          <label>Value (USD) *</label>
          <input type="number" id="d-value" class="input-control" required min="1" placeholder="50000">
        </div>
        <div class="form-group">
          <label>Initial Stage *</label>
          <select id="d-stage" class="input-control">
            <option value="lead">Lead</option>
            <option value="proposal">Proposal</option>
            <option value="negotiation">Negotiation</option>
            <option value="closed_won">Closed Won</option>
            <option value="closed_lost">Closed Lost</option>
          </select>
        </div>
        <div class="form-group">
          <label>Client Contact Link *</label>
          <select id="d-contact" class="input-control">
            ${contactOptions}
          </select>
        </div>
        <div class="form-group">
          <label>Deal Owner *</label>
          <select id="d-assignee" class="input-control">
            ${assigneeOptions}
          </select>
        </div>
        <div class="flex-gap-8" style="justify-content: flex-end; margin-top:20px;">
          <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary">Create Deal</button>
        </div>
      </form>
    `;
    openModal("Log New Opportunity Deal", bodyHtml);
  } catch (err) {
    showToast("Failed to fetch contact directory.", "danger");
  }
};

window.handleCreateDealSubmit = async function(e) {
  e.preventDefault();
  const title = document.getElementById("d-title").value;
  const value = document.getElementById("d-value").value;
  const stage = document.getElementById("d-stage").value;
  const contact_id = document.getElementById("d-contact").value;
  const assigned_user_id = document.getElementById("d-assignee").value;

  try {
    await mockFetch("POST", "/api/deals/create", { title, value, stage, contact_id, assigned_user_id }, currentUser);
    showToast("Deal created successfully", "success");
    closeModal();
    renderDeals();
  } catch (err) {
    showToast(err.message || "Failed to create deal", "danger");
  }
};

window.viewDealDetails = function(id) {
  const deal = db.getDeals().find(d => d.id === id);
  if (!deal) return;

  const contact = db.getContacts().find(c => c.id === deal.contact_id);
  const contactName = contact ? `${contact.first_name} ${contact.last_name}` : "Unknown client";
  
  const users = db.getUsers();
  const assignee = users.find(u => u.id === deal.assigned_user_id);
  const assigneeName = assignee ? assignee.name : "Unassigned";

  const bodyHtml = `
    <div style="display:flex; flex-direction:column; gap:16px;">
      <div>
        <div style="font-size:0.8rem; color:var(--text-muted); text-transform:uppercase; font-weight:bold; margin-bottom:2px;">Deal Target Opportunity</div>
        <h2 style="font-size:1.6rem; font-weight:800; line-height:1.2;">${deal.title}</h2>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
        <div>
          <div style="font-size:0.75rem; color:var(--text-secondary); font-weight:bold;">Deal Value</div>
          <div style="font-size:1.2rem; font-weight:700; color:var(--success);">$${deal.value.toLocaleString()}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-secondary); font-weight:bold;">Current Stage</div>
          <div style="font-size:1.1rem; text-transform:capitalize; font-weight:600; color:var(--accent-primary);">${deal.stage.replace('_', ' ')}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-secondary); font-weight:bold;">Client Account</div>
          <div style="font-size:0.9rem;">👤 ${contactName}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-secondary); font-weight:bold;">Owner Assigned</div>
          <div style="font-size:0.9rem;">👤 ${assigneeName}</div>
        </div>
      </div>

      <div style="justify-content: flex-end; display:flex; margin-top:20px;">
        <button class="btn btn-primary" onclick="closeModal()">Close Details</button>
      </div>
    </div>
  `;
  openModal("Deal Information Overview", bodyHtml);
};

// 5.5 PREMIUM ANALYTICS VIEW (Gated route)
async function renderPremiumAnalytics() {
  const content = document.getElementById("page-content-view");
  if (!content) return;

  // Gated Access Check: Check lock state
  if (!currentUser.is_premium) {
    renderGatedLockScreen(content);
    return;
  }

  try {
    const response = await mockFetch("GET", "/api/analytics/premium", null, currentUser);
    const data = response.data;

    content.innerHTML = `
      <div class="page-header">
        <div>
          <h1 style="display:flex; align-items:center; gap:12px;">
            Revenue Forecasting 
            <span class="user-role-badge premium" style="font-size:0.8rem; padding: 4px 10px;">PREMIUM</span>
          </h1>
          <p>Weighted revenue predictions based on historical conversion probabilities.</p>
        </div>
      </div>

      <div class="grid-stats">
        <div class="card stat-card" style="border-color: rgba(168, 85, 247, 0.4); background: rgba(168, 85, 247, 0.05);">
          <div class="stat-icon purple">🔮</div>
          <div>
            <div class="stat-label">Weighted Pipeline Forecast</div>
            <div class="stat-value" style="color: var(--accent-secondary);">$${Math.round(data.predicted_revenue).toLocaleString()}</div>
          </div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon blue">⚡</div>
          <div>
            <div class="stat-label">Nego → Won Probability</div>
            <div class="stat-value">${data.conversion_rates.nego_to_won}%</div>
          </div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon green">🎯</div>
          <div>
            <div class="stat-label">Lead → Proposal Progress</div>
            <div class="stat-value">${data.conversion_rates.lead_to_proposal}%</div>
          </div>
        </div>
      </div>

      <div class="dashboard-grid">
        <div class="card" style="min-height: 320px;">
          <h3 style="margin-bottom: 20px; font-size: 1.1rem;">Conversion Analytics Performance</h3>
          <div id="premium-chart-container" style="position: relative; width:100%; height:260px;">
            <canvas id="premiumChart"></canvas>
          </div>
        </div>

        <div class="card" style="display: flex; flex-direction: column; justify-content: space-between;">
          <div>
            <h3 style="margin-bottom: 12px; font-size: 1.1rem;">How It's Calculated</h3>
            <p style="color: var(--text-secondary); font-size: 0.9rem; line-height: 1.6; margin-bottom: 16px;">
              Your pipeline forecasting calculations multiply the monetary value of each opportunity deal in your database by their specific progression tier weights.
            </p>
            <ul style="list-style: none; display: flex; flex-direction: column; gap: 8px; font-size: 0.85rem; color: var(--text-secondary);">
              <li>• Lead Stage Weight: <strong>10%</strong></li>
              <li>• Proposal Stage Weight: <strong>30%</strong></li>
              <li>• Negotiation Stage Weight: <strong>60%</strong></li>
              <li>• Closed Won Weight: <strong>100%</strong></li>
            </ul>
          </div>
        </div>
      </div>
    `;

    setTimeout(() => {
      renderPremiumCharts(data.conversion_rates);
    }, 100);

  } catch (err) {
    showToast(err.message || "Failed to load premium forecast details", "danger");
  }
}

function renderPremiumCharts(conversionRates) {
  const canvas = document.getElementById("premiumChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  if (typeof Chart === "undefined") {
    console.warn("Chart.js not loaded. Rendering SVG fallback for premium.");
    const container = document.getElementById("premium-chart-container");
    container.innerHTML = `
      <div style="display:flex; justify-content:space-around; align-items:flex-end; height:100%; padding-top:20px;">
        <div style="display:flex; flex-direction:column; align-items:center; width: 80px;">
          <div style="color: var(--text-primary); font-size:0.8rem; font-weight:bold; margin-bottom:4px;">${conversionRates.lead_to_proposal}%</div>
          <div style="width:100%; height:60%; background:var(--accent-gradient); border-radius: 4px; min-height: 4px;"></div>
          <div style="color: var(--text-secondary); font-size:0.75rem; margin-top:8px;">Lead to Prop</div>
        </div>
        <div style="display:flex; flex-direction:column; align-items:center; width: 80px;">
          <div style="color: var(--text-primary); font-size:0.8rem; font-weight:bold; margin-bottom:4px;">${conversionRates.proposal_to_nego}%</div>
          <div style="width:100%; height:35%; background:var(--accent-gradient); border-radius: 4px; min-height: 4px;"></div>
          <div style="color: var(--text-secondary); font-size:0.75rem; margin-top:8px;">Prop to Nego</div>
        </div>
        <div style="display:flex; flex-direction:column; align-items:center; width: 80px;">
          <div style="color: var(--text-primary); font-size:0.8rem; font-weight:bold; margin-bottom:4px;">${conversionRates.nego_to_won}%</div>
          <div style="width:100%; height:50%; background:var(--accent-gradient); border-radius: 4px; min-height: 4px;"></div>
          <div style="color: var(--text-secondary); font-size:0.75rem; margin-top:8px;">Nego to Won</div>
        </div>
      </div>
    `;
    return;
  }

  new Chart(ctx, {
    type: "line",
    data: {
      labels: ["Lead → Proposal", "Proposal → Nego", "Nego → Won"],
      datasets: [{
        label: "Conversion Target Rate (%)",
        data: [
          conversionRates.lead_to_proposal,
          conversionRates.proposal_to_nego,
          conversionRates.nego_to_won
        ],
        borderColor: "#a855f7",
        backgroundColor: "rgba(168, 85, 247, 0.1)",
        borderWidth: 3,
        tension: 0.35,
        fill: true,
        pointBackgroundColor: "#6366f1",
        pointBorderColor: "#f3f4f6",
        pointRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          min: 0,
          max: 100,
          grid: { color: "rgba(255, 255, 255, 0.05)" },
          ticks: { color: "#9ca3af" }
        },
        x: {
          grid: { display: false },
          ticks: { color: "#9ca3af" }
        }
      }
    }
  });
}

function renderGatedLockScreen(container) {
  container.innerHTML = `
    <div class="gated-lock-container fade-in">
      <div class="lock-icon">🔒</div>
      <h2>Forecasting Locked</h2>
      <p>Premium revenue intelligence forecasting models are gated features available exclusively on the AuraCRM Enterprise / Premium layer plan tier.</p>
      
      <div class="card" style="width: 100%; max-width:400px; padding: 24px; text-align: left; margin-bottom:30px;">
        <h4 style="margin-bottom:8px; font-size:1.05rem;">Demo Features included:</h4>
        <ul style="list-style: none; display:flex; flex-direction:column; gap:8px; font-size:0.85rem; color:var(--text-secondary);">
          <li>✅ Weighted pipeline probability matrices</li>
          <li>✅ Funnel conversion analytics timelines</li>
          <li>✅ Projected forecasting calculations</li>
        </ul>
      </div>

      <button class="btn btn-primary" onclick="simulatePremiumUpgrade()" style="padding: 12px 24px;">
        🚀 Activate Trial (Simulator Bypass)
      </button>
    </div>
  `;
}

window.simulatePremiumUpgrade = function() {
  if (!currentUser) return;
  
  // Update state in localStorage users DB
  const users = db.getUsers();
  const idx = users.findIndex(u => u.id === currentUser.id);
  if (idx !== -1) {
    users[idx].is_premium = true;
    db.saveUsers(users);
  }

  // Update current session
  currentUser.is_premium = true;
  sessionStorage.setItem("aura_session", JSON.stringify(currentUser));
  
  showToast("Enterprise tier trial activated!", "success");
  
  // Re-render navigation sidebar & current route
  renderCurrentRoute();
};

// ==========================================
// 6. APPLICATION INITIATION
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  initDatabase();
  renderCurrentRoute();
});
