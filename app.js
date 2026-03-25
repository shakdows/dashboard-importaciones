const API = "https://script.google.com/macros/s/AKfycbzW4tA9nMx9KdHjRlmbGMl-YMeGFSI1xtG0oM3Hc1bDQZIZ9EAIoiboGPFxPkrYCNRdYA/exec?action=dashboard";

let chart1 = null;
let chart2 = null;

function qs(id) {
  return document.getElementById(id);
}

function money(n) {
  return Number(n || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function safe(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function statusClass(status) {
  const s = String(status || "").toUpperCase();
  if (s === "PAGADO") return "pagado";
  if (s === "POR PAGAR") return "pagar";
  return "sin";
}

async function cargar() {
  const res = await fetch(API);
  const data = await res.json();
  render(data);
}

function render(d) {
  qs("kpis").innerHTML = `
    <div class="kpi"><div class="label">Total registros</div><div class="value">${d.summary.totalRegistros}</div></div>
    <div class="kpi"><div class="label">Trabajado</div><div class="value">${d.summary.trabajado}</div></div>
    <div class="kpi"><div class="label">Falta trabajar</div><div class="value">${d.summary.faltaTrabajar}</div></div>
    <div class="kpi"><div class="label">Pagado</div><div class="value">${d.summary.pagado}</div></div>
    <div class="kpi"><div class="label">Por pagar</div><div class="value">${d.summary.porPagar}</div></div>
    <div class="kpi"><div class="label">Monto total</div><div class="value">${money(d.summary.montoTotal)}</div></div>
  `;

  if (chart1) chart1.destroy();
  if (chart2) chart2.destroy();

  chart1 = new Chart(qs("chartTrabajo"), {
    type: "doughnut",
    data: {
      labels: ["Trabajado", "Falta trabajar"],
      datasets: [{
        data: [d.summary.trabajado, d.summary.faltaTrabajar],
        backgroundColor: ["#22c55e", "#ef4444"]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });

  chart2 = new Chart(qs("chartPago"), {
    type: "doughnut",
    data: {
      labels: ["Pagado", "Por pagar"],
      datasets: [{
        data: [d.summary.pagado, d.summary.porPagar],
        backgroundColor: ["#22c55e", "#ef4444"]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });

  renderCuadroProveedor(d.pagoResumenPorProveedor || []);
  renderDetalleProveedor(d.detalleProveedorFactura || []);
}

function renderCuadroProveedor(rows) {
  let html = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Proveedor</th>
            <th>Cantidad</th>
            <th>Monto Total</th>
          </tr>
        </thead>
        <tbody>
  `;

  rows.forEach(r => {
    html += `
      <tr>
        <td>${safe(r.proveedor)}</td>
        <td>${safe(r.cantidad)}</td>
        <td>${money(r.montoTotal)}</td>
      </tr>
    `;
  });

  html += `
        </tbody>
      </table>
    </div>
  `;

  qs("cuadroProveedor").innerHTML = html;
}

function renderDetalleProveedor(proveedores) {
  let html = "";

  proveedores.forEach(p => {
    html += `
      <div class="provider-card">
        <div class="provider-header">
          <div class="provider-title">${safe(p.proveedor)}</div>
          <div class="provider-total">${money(p.totalMonto)}</div>
        </div>
        <div class="provider-body">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Factura</th>
                  <th>Hoja Ruta</th>
                  <th>Año</th>
                  <th>Estado Pago</th>
                  <th>Monto</th>
                </tr>
              </thead>
              <tbody>
    `;

    (p.items || []).forEach(item => {
      html += `
        <tr>
          <td>${safe(item.factura)}</td>
          <td>${safe(item.hojaRuta)}</td>
          <td>${safe(item.year)}</td>
          <td><span class="status ${statusClass(item.estadoPago)}">${safe(item.estadoPago)}</span></td>
          <td>${money(item.monto)}</td>
        </tr>
      `;
    });

    html += `
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  });

  qs("detalleProveedorFactura").innerHTML = html;
}

qs("btnActualizar").onclick = cargar;

cargar();