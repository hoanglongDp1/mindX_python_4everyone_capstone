async function drawGender() {
  const res = await fetch("/gender-by-ethnicity");   // trùng với @app.route
  const rows = await res.json();

  new Chart(document.getElementById("gender-chart"), {
    type: "bar",
    data: {
      labels: rows.map(r => r.name),
      datasets: [
        { label: "Nữ", data: rows.map(r => r.female), backgroundColor: "#774D78" },
        { label: "Nam", data: rows.map(r => r.male), backgroundColor: "#146B62" }
      ]
    },
    options: { scales: { y: { beginAtZero: true } } }
  });
}
drawGender();