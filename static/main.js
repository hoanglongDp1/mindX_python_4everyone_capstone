const filters = document.getElementById("filters");
const message = document.getElementById("message");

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

const countChart = new Chart(document.getElementById("count-chart"), {
  type: "bar",
  data: {
    labels: [],
    datasets: [{ label: "Số học sinh", data: [], backgroundColor: "#3D6CB9" }]
  },
  options: { maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
});

const distributionChart = new Chart(document.getElementById("distribution-chart"), {
  type: "bar",
  data: {
    labels: [],
    datasets: [
      { label: "Math", data: [], backgroundColor: "#774D78" },
      { label: "Reading", data: [], backgroundColor: "#146B62" },
      { label: "Writing", data: [], backgroundColor: "#C06A14" }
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
    const [summary, averages, distribution] = await Promise.all([
      getJson("/api/summary?" + query),
      getJson("/api/average-score?" + query),
      getJson("/api/distribution?" + query)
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

    // averages -> chart 2 (dùng lại, không cần API mới)
    countChart.data.labels = averages.map(r => r.name);
    countChart.data.datasets[0].data = averages.map(r => r.count);
    countChart.update();

    // distribution -> chart 3
    distributionChart.data.labels = distribution.map(r => r.name);
    distributionChart.data.datasets[0].data = distribution.map(r => r.math);
    distributionChart.data.datasets[1].data = distribution.map(r => r.reading);
    distributionChart.data.datasets[2].data = distribution.map(r => r.writing);
    distributionChart.update();

    message.textContent = summary.count ? "" : "Không có học sinh nào khớp bộ lọc.";
  } catch (err) {
    message.textContent = err.message;
  }
}

// ---------- Ý 2: ẨN Ô LỌC TRÙNG VỚI NHÓM ĐANG CHIA ----------

function hideSameFilter() {
  const group = filters.elements.group.value;                // "lunch", "gender"...
  for (const select of filters.querySelectorAll("select[data-options]")) {
    const same = select.name === group;
    if (same) select.value = "";                             // bỏ lựa chọn cũ để không lọc ngầm
    select.closest("label").style.display = same ? "none" : "";
  }
}

// ---------- Ý 3: XÓA BỘ LỌC ----------

function clearFilters() {
  for (const select of filters.querySelectorAll("select[data-options]")) select.value = "";
  refresh();                                                 // giữ nguyên ô "Chia nhóm theo"
}

// ---------- 3. KHỞI ĐỘNG ----------

async function start() {
  const options = await getJson("/api/options");
  for (const select of document.querySelectorAll("select[data-options]")) {
    if (select.form === filters) select.add(new Option("Tất cả", ""));
    for (const value of options[select.dataset.options]) select.add(new Option(value, value));
  }
  filters.addEventListener("change", () => {
    hideSameFilter();                                        // ẩn trước, rồi mới gọi API
    refresh();
  });
  document.getElementById("clear").addEventListener("click", clearFilters);
  hideSameFilter();
  refresh();
}
start().catch(err => { message.textContent = err.message; });
