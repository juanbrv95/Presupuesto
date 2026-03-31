(function () {
  'use strict';

  const STORAGE_KEY = 'presupuesto_movimientos';

  const form = document.getElementById('formMovimiento');
  const conceptoInput = document.getElementById('concepto');
  const montoInput = document.getElementById('monto');
  const saldoDisplay = document.getElementById('saldoDisplay');
  const tablaCuerpo = document.getElementById('tablaCuerpo');
  const tablaWrap = document.getElementById('tablaWrap');
  const listaVacia = document.getElementById('listaVacia');
  const totalMovimientos = document.getElementById('totalMovimientos');
  const btnLimpiar = document.getElementById('btnLimpiar');

  const formatoMoneda = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  });

  function cargarMovimientos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function guardarMovimientos(movimientos) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(movimientos));
  }

  function saldoActual(movimientos) {
    return movimientos.reduce((acc, m) => {
      const n = Number(m.monto);
      if (Number.isNaN(n)) return acc;
      return m.tipo === 'ingreso' ? acc + n : acc - n;
    }, 0);
  }

  function actualizarSaldoUI(movimientos) {
    const saldo = saldoActual(movimientos);
    saldoDisplay.textContent = formatoMoneda.format(saldo);
    saldoDisplay.classList.remove('saldo-positivo', 'saldo-negativo', 'saldo-cero');
    if (saldo > 0) saldoDisplay.classList.add('saldo-positivo');
    else if (saldo < 0) saldoDisplay.classList.add('saldo-negativo');
    else saldoDisplay.classList.add('saldo-cero');
  }

  function renderTabla(movimientos) {
    const ordenados = [...movimientos].sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
    totalMovimientos.textContent =
      ordenados.length === 1 ? '1 registro' : `${ordenados.length} registros`;

    if (ordenados.length === 0) {
      listaVacia.classList.remove('d-none');
      tablaWrap.classList.add('d-none');
      tablaCuerpo.innerHTML = '';
      return;
    }

    listaVacia.classList.add('d-none');
    tablaWrap.classList.remove('d-none');
    tablaCuerpo.innerHTML = ordenados
      .map((m) => {
        const esIngreso = m.tipo === 'ingreso';
        const badgeClass = esIngreso ? 'badge-ingreso' : 'badge-egreso';
        const icono = esIngreso ? 'arrow-down-circle' : 'arrow-up-circle';
        const etiqueta = esIngreso ? 'Ingreso' : 'Gasto';
        const signo = esIngreso ? '+' : '−';
        const monto = Number(m.monto);
        const textoMonto = formatoMoneda.format(Number.isNaN(monto) ? 0 : monto);
        const concepto = escapeHtml(m.concepto || '');
        return `
          <tr>
            <td>
              <span class="badge rounded-pill ${badgeClass}">
                <i class="bi bi-${icono} me-1"></i>${etiqueta}
              </span>
            </td>
            <td>${concepto}</td>
            <td class="text-end fw-semibold ${esIngreso ? 'text-success' : 'text-danger'}">
              ${signo} ${textoMonto}
            </td>
            <td class="text-end">
              <button type="button" class="btn btn-sm btn-outline-danger border-0" data-id="${m.id}" title="Eliminar" aria-label="Eliminar movimiento">
                <i class="bi bi-x-lg"></i>
              </button>
            </td>
          </tr>`;
      })
      .join('');
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function refrescar() {
    const movimientos = cargarMovimientos();
    actualizarSaldoUI(movimientos);
    renderTabla(movimientos);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const tipo = form.querySelector('input[name="tipo"]:checked')?.value;
    const concepto = conceptoInput.value.trim();
    const montoRaw = montoInput.value.replace(',', '.');
    const monto = parseFloat(montoRaw, 10);

    let valido = true;
    conceptoInput.classList.remove('is-invalid');
    montoInput.classList.remove('is-invalid');

    if (!concepto) {
      conceptoInput.classList.add('is-invalid');
      valido = false;
    }
    if (!Number.isFinite(monto) || monto <= 0) {
      montoInput.classList.add('is-invalid');
      valido = false;
    }
    if (!valido) return;

    const movimientos = cargarMovimientos();
    movimientos.push({
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random(),
      tipo: tipo === 'egreso' ? 'egreso' : 'ingreso',
      concepto,
      monto,
      fecha: Date.now(),
    });
    guardarMovimientos(movimientos);
    form.reset();
    document.getElementById('tipoIngreso').checked = true;
    refrescar();
    conceptoInput.focus();
  });

  tablaCuerpo.addEventListener('click', function (e) {
    const btn = e.target.closest('button[data-id]');
    if (!btn) return;
    const id = btn.getAttribute('data-id');
    let movimientos = cargarMovimientos().filter((m) => m.id !== id);
    guardarMovimientos(movimientos);
    refrescar();
  });

  btnLimpiar.addEventListener('click', function () {
    if (!cargarMovimientos().length) return;
    if (!confirm('¿Seguro que quieres borrar todos los movimientos?')) return;
    localStorage.removeItem(STORAGE_KEY);
    refrescar();
  });

  refrescar();
})();
