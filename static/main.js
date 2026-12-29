const filters = document.getElementById("filters");
const addForm = document.getElementById("add");
const message = document.getElementById("message");
const addMessage = document.getElementById("add-message");

// ---------- 1. TẠO CHART RỖNG, MỘT LẦN ----------

const averageChart = new Chart(document.getElementById("average-chart"), {
  type: "bar",
  data: {
    labels: [],
    datasets: [
      { label: "Math", data: [], backgroundColor: "#774D78" },
      { label: "Reading", data: [], backgroundColor: "#146B62" },
      { label: "Writing", data: [], backgroundColor: "#C06A14" }
    ]
  },
  options: { maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }
});

const genderChart = new Chart(document.getElementById("gender-chart"), {
  type: "bar",
  data: {
    labels: [],
    datasets: [
      { label: "Nữ", data: [], backgroundColor: "#774D78" },
      { label: "Nam", data: [], backgroundColor: "#146B62" }
    ]
  },
  options: { maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
});

// ---------- 2. GET ----------

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("API lỗi " + res.status + ": " + url);
  return res.json();
}

let turn = 0;

async function refresh() {
  const mine = ++turn;
  const query = new URLSearchParams(new FormData(filters));   // group=lunch&gender=female...
  try {
    const [summary, averages, genders] = await Promise.all([
      getJson("/api/summary?" + query),
      getJson("/api/average-score?" + query),
      getJson("/api/gender-by-ethnicity?" + query)
    ]);
    if (mine !== turn) return;   // user đã đổi filter tiếp, bỏ kết quả cũ

    // summary -> 4 thẻ số
    for (const key of ["count", "math", "reading", "writing"]) {
      document.getElementById(key).textContent = summary[key] ?? "–";
    }

    // averages -> chart 1
    averageChart.data.labels = averages.map(r => r.name);
    averageChart.data.datasets[0].data = averages.map(r => r.math);
    averageChart.data.datasets[1].data = averages.map(r => r.reading);
    averageChart.data.datasets[2].data = averages.map(r => r.writing);
    averageChart.update();

    // genders -> chart 2
    genderChart.data.labels = genders.map(r => r.name);
    genderChart.data.datasets[0].data = genders.map(r => r.female);
    genderChart.data.datasets[1].data = genders.map(r => r.male);
    genderChart.update();

    message.textContent = summary.count ? "" : "Không có học sinh nào khớp bộ lọc.";
  } catch (err) {
    message.textContent = err.message;
  }
}

// ---------- 3. POST ----------

async function addStudent(event) {
  event.preventDefault();                                   // không cho trang tải lại
  const body = Object.fromEntries(new FormData(addForm));
  for (const s of ["math", "reading", "writing"]) body[s] = Number(body[s]);   // form luôn trả về chữ

  try {
    const res = await fetch("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const result = await res.json();
    if (!res.ok) { addMessage.textContent = result.error; return; }
    addMessage.textContent = result.message + ". Tổng: " + result.count;
    addForm.reset();
    refresh();                                              // GET lại để chart có học sinh mới
  } catch (err) {
    addMessage.textContent = "Không gửi được: " + err.message;
  }
}

// ---------- 4. KHỞI ĐỘNG ----------

async function start() {
  const options = await getJson("/api/options");
  for (const select of document.querySelectorAll("select[data-options]")) {
    if (select.form === filters) select.add(new Option("Tất cả", ""));
    for (const value of options[select.dataset.options]) select.add(new Option(value, value));
  }
  filters.addEventListener("change", refresh);
  addForm.addEventListener("submit", addStudent);
  refresh();
}
start().catch(err => { message.textContent = err.message; });
