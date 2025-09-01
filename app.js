const API = "https://dummyjson.com";
const grid = document.getElementById("grid");
const statusBox = document.getElementById("status");

const searchInput = document.getElementById("searchInput");
const genderSelect = document.getElementById("genderSelect");
const limitSelect = document.getElementById("limitSelect");
const refreshBtn = document.getElementById("refreshBtn");

const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const pageInfo = document.getElementById("pageInfo");

let state = {
  q: "",
  gender: "",
  limit: parseInt(limitSelect.value, 10),
  skip: 0,
  total: 0
};

function showStatus(msg, type = "info") {
  statusBox.textContent = msg;
  statusBox.hidden = !msg;
  statusBox.style.borderColor = type === "error" ? "#b34d4d" : "var(--line)";
  statusBox.style.color = type === "error" ? "#ffb3b3" : "var(--muted)";
}

function skeletons(n = 8) {
  grid.innerHTML = "";
  for (let i = 0; i < n; i++) {
    const s = document.createElement("div");
    s.className = "skeleton";
    grid.appendChild(s);
  }
}

function makeCard(user) {
  const tpl = document.getElementById("cardTpl").content.cloneNode(true);
  const img = tpl.querySelector(".avatar");
  const name = tpl.querySelector(".name");
  const email = tpl.querySelector(".email");
  const phone = tpl.querySelector(".phone");
  const company = tpl.querySelector(".company");
  const gender = tpl.querySelector(".gender");
  const age = tpl.querySelector(".age");
  const country = tpl.querySelector(".country");

  img.src = user.image;
  img.alt = `${user.firstName} ${user.lastName}`;
  name.textContent = `${user.firstName} ${user.lastName}`;
  email.textContent = user.email;
  phone.textContent = user.phone;
  company.textContent = user.company?.name ? `@ ${user.company.name}` : "";
  gender.textContent = user.gender;
  age.textContent = `${user.age} yrs`;
  country.textContent = user.address?.country || "—";

  return tpl;
}

function updatePager() {
  const { skip, limit, total } = state;
  const page = Math.floor(skip / limit) + 1;
  const maxPage = Math.max(1, Math.ceil(total / limit));
  pageInfo.textContent = `Page ${page} / ${maxPage}`;
  prevBtn.disabled = skip === 0;
  nextBtn.disabled = skip + limit >= total;
}

async function fetchUsers() {
  const { q, limit, skip, gender } = state;

  // Build URL:
  // - if q present -> use /users/search?q=
  // - else -> /users?limit=&skip=
  const base = q ? `${API}/users/search?q=${encodeURIComponent(q)}` 
                 : `${API}/users`;
  const url = new URL(base);
  url.searchParams.set("limit", limit);
  url.searchParams.set("skip", skip);

  skeletons(limit);

  try {
    showStatus("Loading users…");
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    // Normalize shape: {users, total}
    const users = Array.isArray(data.users) ? data.users : [];
    state.total = typeof data.total === "number" ? data.total : users.length;

    // Optional client-side gender filter (DummyJSON also supports /filter, but this keeps it simple)
    const filtered = gender ? users.filter(u => u.gender === gender) : users;

    grid.innerHTML = "";
    if (filtered.length === 0) {
      grid.innerHTML = `<p style="grid-column:1/-1;color:var(--muted);">No users found.</p>`;
    } else {
      filtered.forEach(u => grid.appendChild(makeCard(u)));
    }

    updatePager();
    showStatus(`Loaded ${filtered.length} of ${state.total} users.`);
  } catch (err) {
    console.error(err);
    grid.innerHTML = "";
    showStatus("Failed to load users. Please try again.", "error");
  }
}

// Event wiring
searchInput.addEventListener("input", debounce(() => {
  state.q = searchInput.value.trim();
  state.skip = 0;
  fetchUsers();
}, 350));

genderSelect.addEventListener("change", () => {
  state.gender = genderSelect.value;
  state.skip = 0;
  fetchUsers();
});

limitSelect.addEventListener("change", () => {
  state.limit = parseInt(limitSelect.value, 10);
  state.skip = 0;
  fetchUsers();
});

prevBtn.addEventListener("click", () => {
  state.skip = Math.max(0, state.skip - state.limit);
  fetchUsers();
});
nextBtn.addEventListener("click", () => {
  state.skip = state.skip + state.limit;
  fetchUsers();
});

refreshBtn.addEventListener("click", () => fetchUsers());

// Simple debounce helper
function debounce(fn, ms){
  let t; 
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn.apply(null,args), ms) };
}

// Initial load
fetchUsers();
