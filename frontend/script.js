const API_BASE = "http://localhost:4000/api";  // backend portingizga moslashtiring
let currentUser = null;

function getToken() {
  return localStorage.getItem("accessToken");
}

function setToken(token) {
  localStorage.setItem("accessToken", token);
}

function removeToken() {
  localStorage.removeItem("accessToken");
}

async function apiFetch(endpoint, options = {}) {
  const headers = { "Content-Type": "application/json" };
  if (getToken()) {
    headers["Authorization"] = `Bearer ${getToken()}`;
  }

  const res = await fetch(API_BASE + endpoint, {
    ...options,
    headers,
    credentials: "include"   // refresh token cookie uchun
  });

  if (res.status === 401 || res.status === 403) {
    const refreshed = await tryRefreshToken();
    if (refreshed) return apiFetch(endpoint, options);
    logout();
    showModal();
    alert("Sessiya tugadi. Iltimos qayta kiring.");
    return null;
  }

  let data;
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    throw new Error(data.message || `Xatolik: ${res.status}`);
  }
  return data;
}

async function tryRefreshToken() {
  try {
    const res = await fetch(API_BASE + "/auth/refresh", {
      method: "POST",
      credentials: "include"
    });
    const data = await res.json();
    if (res.ok && data.accessToken) {
      setToken(data.accessToken);
      return true;
    }
  } catch {}
  return false;
}

function showModal() {
  document.getElementById("auth-modal").style.display = "flex";
}

function hideModal() {
  document.getElementById("auth-modal").style.display = "none";
}

function showAuthForm(formId) {
  document.querySelectorAll(".auth-form").forEach(form => {
    form.style.display = "none";
  });
  const target = document.getElementById(formId);
  if (target) {
    target.style.display = "block";
  }
}

function updateAuthUI() {
  const loggedIn = !!getToken() && currentUser;
  document.getElementById("user-menu").style.display = loggedIn ? "flex" : "none";
  document.getElementById("btn-show-login").style.display = loggedIn ? "none" : "inline-block";
  document.getElementById("btn-show-register").style.display = loggedIn ? "none" : "inline-block";
  document.getElementById("btn-add-car").style.display = loggedIn ? "inline-block" : "none";

  if (loggedIn && currentUser) {
    document.getElementById("current-user-name").textContent = currentUser.full_name || currentUser.email;
  }
}

// ---------------------------
// Mashinalar va kategoriyalar yuklash (oldingi kod bilan bir xil)
async function loadCategories() {
  try {
    const res = await apiFetch("/categories");
    const cats = res.data || [];

    const filterSelect = document.getElementById("filter-category");
    const addSelect = document.getElementById("select-category-add");

    filterSelect.innerHTML = '<option value="">Barcha kategoriyalar</option>';
    if (addSelect) addSelect.innerHTML = '<option value="">Tanlang</option>';

    cats.forEach(c => {
      const opt = `<option value="${c._id}">${c.name}</option>`;
      filterSelect.insertAdjacentHTML("beforeend", opt);
      if (addSelect) addSelect.insertAdjacentHTML("beforeend", opt);
    });
  } catch (err) {
    console.error("Kategoriyalar yuklanmadi", err);
  }
}

async function loadCars(categoryId = "") {
  try {
    let url = "/cars";
    if (categoryId) url += `/category/${categoryId}`;

    const res = await apiFetch(url);
    const cars = res.data || [];

    const container = document.getElementById("cars-list");
    container.innerHTML = "";

    cars.forEach(car => {
      const card = document.createElement("div");
      card.className = "car-card";
      card.innerHTML = `
        ${car.images?.[0] ? `<img src="${API_BASE.replace("/api", "")}${car.images[0]}" alt="${car.marka} ${car.model}">` : '<div class="no-image">Rasm yo‘q</div>'}
        <div class="car-info">
          <h3>${car.marka} ${car.model}</h3>
          <div class="price">${car.price.toLocaleString('uz-UZ')} so‘m</div>
          <div class="car-meta">
            ${car.year} y • ${car.distance.toLocaleString('uz-UZ')} km • ${car.gearbox}
          </div>
          <div class="car-meta">${car.category?.name || "?"}</div>
        </div>
      `;
      card.addEventListener("click", () => showCarDetail(car._id));
      container.appendChild(card);
    });
  } catch (err) {
    console.error(err);
  }
}

async function showCarDetail(id) {
  try {
    const res = await apiFetch(`/cars/${id}`);
    const car = res.data;

    document.getElementById("car-detail-content").innerHTML = `
      <h2>${car.marka} ${car.model} (${car.year})</h2>
      ${car.images?.[0] ? `<img src="${API_BASE.replace("/api", "")}${car.images[0]}" alt="rasm">` : '<p>Rasm yo‘q</p>'}
      <div class="price big">${car.price.toLocaleString('uz-UZ')} so‘m</div>
      <p><strong>Yurgan masofa:</strong> ${car.distance.toLocaleString('uz-UZ')} km</p>
      <p><strong>Rang:</strong> ${car.color || "ko‘rsatilmagan"}</p>
      <p><strong>Karobka:</strong> ${car.gearbox}</p>
      <p><strong>Kategoriya:</strong> ${car.category?.name || "?"}</p>
      ${car.description ? `<p><strong>Tavsif:</strong> ${car.description}</p>` : ""}
      <p><small>${new Date(car.createdAt).toLocaleString('uz-UZ')}</small></p>
    `;

    showSection("car-detail-section");
  } catch (err) {
    alert(err.message);
  }
}

function showSection(sectionId) {
  document.querySelectorAll("main > section").forEach(s => s.style.display = "none");
  document.getElementById(sectionId).style.display = "block";
}

// ---------------------------
// EVENTS
// ---------------------------
document.getElementById("btn-show-login")?.addEventListener("click", () => {
  showModal();
  showAuthForm("form-login");
});

document.getElementById("btn-show-register")?.addEventListener("click", () => {
  showModal();
  showAuthForm("form-register");
});

document.getElementById("modal-close")?.addEventListener("click", hideModal);

document.querySelectorAll(".auth-links a, .auth-links button").forEach(link => {
  link.addEventListener("click", e => {
    if (link.id === "link-to-register") {
      e.preventDefault();
      showAuthForm("form-register");
    } else if (link.id === "link-to-login") {
      e.preventDefault();
      showAuthForm("form-login");
    } else if (link.id === "link-forgot") {
      e.preventDefault();
      showAuthForm("form-forgot");
    } else if (link.id === "link-back-to-login") {
      e.preventDefault();
      showAuthForm("form-login");
    }
  });
});

// REGISTER
document.getElementById("register-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target));

  try {
    await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify(body)
    });

    alert("Hisob yaratildi!\nEmail'ingizga tasdiqlash kodi yuborildi.");

    showAuthForm("form-verify");
    document.querySelector("#verify-form input[name='email']").value = body.email;
  } catch (err) {
    alert(err.message);
  }
});

// VERIFY OTP
document.getElementById("verify-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target));

  try {
    await apiFetch("/auth/verify", {
      method: "POST",
      body: JSON.stringify(body)
    });

    alert("Tasdiqlandi! Endi kirishingiz mumkin.");

    showAuthForm("form-login");
    document.querySelector("#login-form input[name='email']").value = body.email;
  } catch (err) {
    alert(err.message);
  }
});

// RESEND OTP
document.getElementById("btn-resend-otp")?.addEventListener("click", async e => {
  e.preventDefault();
  const email = document.querySelector("#verify-form input[name='email']").value;
  if (!email) return;

  try {
    await apiFetch("/auth/resend-otp", {
      method: "POST",
      body: JSON.stringify({ email })
    });
    alert("Yangi kod yuborildi!");
  } catch (err) {
    alert(err.message);
  }
});

// LOGIN
document.getElementById("login-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target));

  try {
    const res = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify(body)
    });

    setToken(res.accessToken);
    currentUser = res.user;

    updateAuthUI();
    hideModal();
    showSection("cars-section");
    loadCars();

    setTimeout(() => {
      alert(`Xush kelibsiz, ${currentUser.full_name || "foydalanuvchi"}!`);
    }, 400);
  } catch (err) {
    alert(err.message);
  }
});

// LOGOUT
document.getElementById("btn-logout")?.addEventListener("click", async () => {
  try {
    await fetch(API_BASE + "/auth/logout", {
      method: "POST",
      credentials: "include"
    });
  } catch {}
  removeToken();
  currentUser = null;
  updateAuthUI();
  showSection("cars-section");
});

// Yangi e'lon qo'shish (oldingi kod bilan bir xil)
document.getElementById("add-car-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const formData = new FormData(e.target);

  try {
    const res = await fetch(API_BASE + "/cars", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${getToken()}`
      },
      body: formData,
      credentials: "include"
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Xato");
    }

    alert("E'lon muvaffaqiyatli joylashtirildi!");
    showSection("cars-section");
    loadCars();
  } catch (err) {
    alert(err.message);
  }
});

// Filter
document.getElementById("filter-category")?.addEventListener("change", e => {
  loadCars(e.target.value);
});

document.getElementById("btn-add-car")?.addEventListener("click", () => {
  showSection("add-car-section");
});

document.getElementById("btn-back-to-list")?.addEventListener("click", () => {
  showSection("cars-section");
});

// INIT
document.addEventListener("DOMContentLoaded", async () => {
  updateAuthUI();
  await loadCategories();
  await loadCars();
});