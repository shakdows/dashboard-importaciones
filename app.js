const API = "https://script.google.com/macros/s/AKfycbzW4tA9nMx9KdHjRlmbGMl-YMeGFSI1xtG0oM3Hc1bDQZIZ9EAIoiboGPFxPkrYCNRdYA/exec?action=dashboard";

let chartTrabajo = null;
let chartPago = null;

function qs(id) {
  return document.getElementById(id);
}

function safe(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function money(n) {
  return Number(n || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function statusClass(status) {
  const s = String(status || "").toUpperCase();
  if (s === "PAGADO") return "pagado";
  if (s === "POR PAGAR") return "pagar";
  return "sin";
}

function fillSelect(id, values, label) {
  const el = qs(id);
  const current = el.dataset.selected || "";
  el.innerHTML = `<option value="">${label}</option>`;

  (values || []).forEach(v => {
    const option = document.createElement("option");
    option.value = v;
    option.textContent = v;
    if (String(v) === String(current)) option.selected = true;
    el.appendChild(option);
  });
}

function saveSelections() {
  ["year", "proveedor", "agenteAduana", "naviera", "estado", "estadoTrabajo", "estadoPago"].forEach(id => {
    qs(id).dataset.selected = qs(id).value;
  });
}

function getFilters() {
  return {
    year: qs("year").value,
    proveedor: qs("proveedor").value,
    agenteAduana: qs("agenteAduana").value,
    naviera: qs("naviera").value,
    estado: qs("estado").value,
    estadoTrabajo: qs("estadoTrabajo").value,
    estadoPago: qs("estadoPago").value,
    factura: qs("factura").value
  };
}

function buildUrl(filters = {}) {
  const url = new URL(API);
  Object.entries(filters).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });
  return url.toString();
}

async function cargar(filters = {}) {
  saveSelections();
  const res = await fetch(buildUrl(filters));
  const data = await res.json();
  render(data);
}

function render(data) {
  fillFilters(data);
  renderKpis(data.summary);
  renderCharts(data.summary);
  renderCuadroFinanciero(data.pagoResumen);
  renderResumenAgente(data.byAgente || []);
  renderCuadroProveedor(data.pagoResumenPorProveedor || []);
  renderResumenYear(data.byYear || []);
  renderDetalleProveedor(data.detalleProveedorFactura || []);
}

function fillFilters(data) {
  fillSelect("year", data.filters?.years || [], "Todos los años");
  fillSelect("proveedor", data.filters?.proveedores || [], "Todos los proveedores");
  fillSelect("agenteAduana", data.filters?.agentes || [], "Todos los agentes");
  fillSelect("naviera", data.filters?.navieras || [], "Todas las navieras");
  fillSelect("estado", data.filters?.estados || [], "Todos los estados");
  fillSelect("estadoTrabajo", data.filters?.estadosTrabajo || [], "Todo trabajo");
  fillSelect("estadoPago", data.filters?.estadosPago || [], "Todo pago");
}

function renderKpis(summary) {
  qs("kpis").innerHTML = `
    <div class="kpi"><div class="label">Total registros</div><div class="value">${summary.totalRegistros}</div></div>
    <div class="kpi"><div class="label">Trabajado</div><div class="value">${summary.trabajado}</div></div>
    <div class="kpi"><div class="label">Falta trabajar</div><div class="value">${summary.faltaTrabajar}</div></div>
    <div class="kpi"><div class="label">Pagado</div><div class="value">${summary.pagado}</div></div>
    <div class="kpi"><div class="label">Por pagar</div><div class="value">${summary.porPagar}</div></div>
    <div class="kpi"><div class="label">Monto total</div><div class="value">${money(summary.montoTotal)}</div></div>
  `;
}

function renderCharts(summary) {
  if (chartTrabajo) chartTrabajo.destroy();
  if (chartPago) chartPago.destroy();

  chartTrabajo = new Chart(qs("chartTrabajo"), {
    type: "doughnut",
    data: {
      labels: ["Trabajado", "Falta trabajar"],
      datasets: [{
        data: [summary.trabajado, summary.faltaTrabajar],
        backgroundColor: ["#16a34a", "#e53935"],
        borderColor: "#ffffff",
        borderWidth: 3,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 900,
        easing: "easeOutQuart"
      },
      plugins: {
        legend: {
          position: "top"
        }
      }
    }
  });

  chartPago = new Chart(qs("chartPago"), {
    type: "doughnut",
    data: {
      labels: ["Pagado", "Por pagar", "Sin programar", "Sin dato"],
      datasets: [{
        data: [
          summary.pagado || 0,
          summary.porPagar || 0,
          summary.sinProgramar || 0,
          summary.sinDatoPago || 0
        ],
        backgroundColor: ["#16a34a", "#e53935", "#6b7280", "#f59e0b"],
        borderColor: "#ffffff",
        borderWidth: 3,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 900,
        easing: "easeOutQuart"
      },
      plugins: {
        legend: {
          position: "top"
        }
      }
    }
  });
}

function renderCuadroFinanciero(p) {
  qs("cuadroFinanciero").innerHTML = `
    <div class="finance-grid">
      <div class="finance-box">
        <div class="title">Pagado</div>
        <div class="big">${money(p.montoPagado)}</div>
        <div class="small">Registros: ${p.totalPagado}</div>
      </div>
      <div class="finance-box">
        <div class="title">Por pagar</div>
        <div class="big">${money(p.montoPorPagar)}</div>
        <div class="small">Registros: ${p.totalPorPagar}</div>
      </div>
      <div class="finance-box">
        <div class="title">Sin programar</div>
        <div class="big">${money(p.montoSinProgramar)}</div>
        <div class="small">Registros: ${p.totalSinProgramar}</div>
      </div>
    </div>
  `;
}

function renderResumenAgente(rows) {
  let html = `
    <table>
      <thead>
        <tr>
          <th>Agente</th>
          <th>Cantidad</th>
          <th>Monto</th>
        </tr>
      </thead>
      <tbody>
  `;

  rows.forEach(r => {
    html += `
      <tr>
        <td>${safe(r.agente)}</td>
        <td>${safe(r.cantidad)}</td>
        <td>${money(r.monto)}</td>
      </tr>
    `;
  });

  html += `</tbody></table>`;
  qs("tableAgente").innerHTML = html;
}

function renderCuadroProveedor(rows) {
  let html = `
    <table>
      <thead>
        <tr>
          <th>Proveedor</th>
          <th>Cantidad</th>
          <th>Monto Pagado</th>
          <th>Monto Por Pagar</th>
          <th>Monto Sin Programar</th>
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
        <td>${money(r.montoPagado)}</td>
        <td>${money(r.montoPorPagar)}</td>
        <td>${money(r.montoSinProgramar)}</td>
        <td>${money(r.montoTotal)}</td>
      </tr>
    `;
  });

  html += `</tbody></table>`;
  qs("cuadroProveedor").innerHTML = html;
}

function renderResumenYear(rows) {
  let html = `
    <table>
      <thead>
        <tr>
          <th>Año</th>
          <th>Cantidad</th>
          <th>Monto</th>
        </tr>
      </thead>
      <tbody>
  `;

  rows.forEach(r => {
    html += `
      <tr>
        <td>${safe(r.year)}</td>
        <td>${safe(r.cantidad)}</td>
        <td>${money(r.monto)}</td>
      </tr>
    `;
  });

  html += `</tbody></table>`;
  qs("tableYear").innerHTML = html;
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

function bindEvents() {
  qs("btnActualizar").addEventListener("click", () => cargar(getFilters()));
  qs("btnFiltrar").addEventListener("click", () => cargar(getFilters()));
  qs("btnLimpiar").addEventListener("click", () => {
    ["year", "proveedor", "agenteAduana", "naviera", "estado", "estadoTrabajo", "estadoPago", "factura"].forEach(id => {
      qs(id).value = "";
      if (qs(id).dataset) qs(id).dataset.selected = "";
    });
    cargar({});
  });
}

bindEvents();
cargar();