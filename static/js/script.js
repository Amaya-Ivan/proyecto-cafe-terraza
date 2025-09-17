document.addEventListener('DOMContentLoaded', () => {

    // --- ELEMENTOS DEL DOM ---
    const loginForm = document.getElementById('login-form');
    const logoutBtn = document.getElementById('logout-btn');
    const navLinks = document.querySelectorAll('.nav-link');
    const moduleCards = document.querySelectorAll('.card');

    // Módulos
    const contentModules = {
        'presentacion': document.getElementById('presentacion-module'),
        'menu': document.getElementById('menu-module'),
        'pedidos': document.getElementById('pedidos-module'),
        'mesas': document.getElementById('mesas-module'),
        'facturacion': document.getElementById('facturacion-module'),
        'welcome': document.getElementById('welcome-message')
    };

    // --- Elementos de Pedidos ---
    const crearPedidoBtn = document.getElementById('crear-pedido-btn');
    const modalNuevoPedido = document.getElementById('modal-nuevo-pedido');
    const cerrarModalPedidoBtn = document.getElementById('cerrar-modal-pedido');
    const nuevoPedidoForm = document.getElementById('nuevo-pedido-form');
    const menuProductosSelect = document.getElementById('menu-productos');
    const addProductoPedidoBtn = document.getElementById('add-producto-pedido-btn');
    const pedidoItemsList = document.getElementById('pedido-items-list');
    const pedidoTotalSpan = document.getElementById('pedido-total');
    const tablaPedidosContainer = document.getElementById('tabla-pedidos-container');

    // --- Estado de la aplicación ---
    let menuItems = [];
    let currentPedidoItems = [];


    // --- FUNCIONES DE LA INTERFAZ ---
    function showModule(moduleId) {
        Object.values(contentModules).forEach(module => module.classList.add('hidden'));
        const moduleToShow = contentModules[moduleId];
        if (moduleToShow) {
            moduleToShow.classList.remove('hidden');
        }
    }


    // --- LÓGICA DE LOGIN/LOGOUT ---
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;

            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (res.ok) {
                window.location.href = '/dashboard';
            } else {
                alert('Credenciales incorrectas.');
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await fetch('/api/logout');
            window.location.href = '/login';
        });
    }


    // --- NAVEGACIÓN PRINCIPAL ---
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            const moduleId = link.dataset.module;
            if (moduleId) {
                showModule(moduleId);
                // Cargar el contenido del módulo correspondiente
                switch (moduleId) {
                    case 'menu':
                        loadMenuModule();
                        break;
                    case 'pedidos':
                        loadPedidosModule();
                        break;
                }
            } else {
                showModule('welcome');
            }
        });
    });

    moduleCards.forEach(card => {
        card.addEventListener('click', () => {
            const moduleId = card.dataset.module;
            showModule(moduleId);
            navLinks.forEach(link => {
                link.classList.toggle('active', link.dataset.module === moduleId);
            });
            // Cargar el contenido del módulo correspondiente
            switch (moduleId) {
                case 'menu':
                    loadMenuModule();
                    break;
                case 'pedidos':
                    loadPedidosModule();
                    break;
            }
        });
    });


    // --- LÓGICA DEL MÓDULO DE MENÚ ---
    async function loadMenuModule() {
        try {
            const res = await fetch('/api/menu');
            if (!res.ok) throw new Error('Error al cargar el menú');
            const productos = await res.json();
            const tablaMenuContainer = document.getElementById('tabla-menu-container');
            let html = `<table><thead><tr><th>Nombre</th><th>Categoría</th><th>Precio</th></tr></thead><tbody>`;
            productos.forEach(p => {
                html += `<tr><td>${p.nombre}</td><td>${p.categoria}</td><td>$${p.precio.toFixed(2)}</td></tr>`;
            });
            html += `</tbody></table>`;
            tablaMenuContainer.innerHTML = html;
        } catch (error) {
            console.error('Error en loadMenuModule:', error);
            document.getElementById('tabla-menu-container').innerHTML = `<p>Error al cargar el menú.</p>`;
        }
    }


    // --- LÓGICA DEL MÓDULO DE PEDIDOS ---

    // Cargar y mostrar la tabla de pedidos
    async function loadPedidosModule() {
    try {
        const res = await fetch('/api/pedidos');
        if (!res.ok) throw new Error('Error al cargar los pedidos');
        const pedidos = await res.json();
        
        // <<< MODIFICADO: Añadido 'Descripción' a la cabecera de la tabla
        let html = `<table><thead><tr><th>ID</th><th>Cliente</th><th>Descripción</th><th>Total</th><th>Fecha</th><th>Acciones</th></tr></thead><tbody>`;
        
        pedidos.forEach(p => {
            const fechaFormateada = new Date(p.fecha).toLocaleString();
            html += `
                <tr>
                    <td>${p.id}</td>
                    <td>${p.cliente || 'Consumidor Final'}</td>
                    
                    <td>${p.descripcion || 'Sin descripción'}</td>

                    <td>$${p.total.toFixed(2)}</td>
                    <td>${fechaFormateada}</td>
                    <td>
                        <button class="btn btn-delete" data-id="${p.id}">Eliminar</button>
                    </td>
                </tr>`;
        });
        html += `</tbody></table>`;
        tablaPedidosContainer.innerHTML = html;
    } catch (error) {
        console.error('Error en loadPedidosModule:', error);
        tablaPedidosContainer.innerHTML = `<p>Error al cargar los pedidos.</p>`;
    }
}

    // Abrir el modal para crear un nuevo pedido
    async function openNuevoPedidoModal() {
        currentPedidoItems = [];
        nuevoPedidoForm.reset();
        renderCurrentPedido();

        try {
            const res = await fetch('/api/menu');
            if (!res.ok) throw new Error('No se pudo cargar el menú para el pedido.');
            menuItems = await res.json();
            
            menuProductosSelect.innerHTML = menuItems
                .map(item => `<option value="${item.id}">${item.nombre} - $${item.precio.toFixed(2)}</option>`)
                .join('');
            
            modalNuevoPedido.classList.remove('hidden');
        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    }
    
    // Añadir un producto a la lista del pedido actual
    function addProductoAlPedido() {
        const selectedId = parseInt(menuProductosSelect.value);
        const producto = menuItems.find(item => item.id === selectedId);

        if (producto) {
            currentPedidoItems.push(producto);
            renderCurrentPedido();
        }
    }
    
    // Renderizar la lista de items y el total en el modal
    function renderCurrentPedido() {
        pedidoItemsList.innerHTML = '';
        let total = 0;
        
        currentPedidoItems.forEach((item, index) => {
            const li = document.createElement('li');
            li.textContent = `${item.nombre} - $${item.precio.toFixed(2)}`;
            const removeBtn = document.createElement('button');
            removeBtn.textContent = 'Quitar';
            removeBtn.type = 'button';
            removeBtn.classList.add('btn-remove-item');
            removeBtn.onclick = () => {
                currentPedidoItems.splice(index, 1);
                renderCurrentPedido();
            };
            li.appendChild(removeBtn);
            pedidoItemsList.appendChild(li);
            total += item.precio;
        });

        pedidoTotalSpan.textContent = total.toFixed(2);
    }
    
    // Guardar el nuevo pedido
    async function handleSavePedido(e) {
        e.preventDefault();
        
        if (currentPedidoItems.length === 0) {
            alert('Debes agregar al menos un producto al pedido.');
            return;
        }

        const cliente = document.getElementById('cliente-pedido').value;
        const total = currentPedidoItems.reduce((sum, item) => sum + item.precio, 0);

        const nuevoPedido = {
            cliente: cliente || 'Consumidor Final',
            items: currentPedidoItems.map(item => ({ id: item.id, nombre: item.nombre, precio: item.precio })),
            total: total
        };

        try {
            const res = await fetch('/api/pedidos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nuevoPedido)
            });

            if (res.ok) {
                alert('¡Pedido creado con éxito!');
                modalNuevoPedido.classList.add('hidden');
                loadPedidosModule();
            } else {
                throw new Error('Error al crear el pedido.');
            }
        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    }
    
    // Eliminar un pedido
    async function handleDeletePedido(pedidoId) {
        if (!confirm(`¿Estás seguro de que quieres eliminar el pedido #${pedidoId}?`)) {
            return;
        }

        try {
            const res = await fetch(`/api/pedidos/${pedidoId}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                alert(`Pedido #${pedidoId} eliminado con éxito.`);
                loadPedidosModule();
            } else {
                throw new Error(`Error al eliminar el pedido #${pedidoId}.`);
            }
        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    }


    // EVENT LISTENERS PARA PEDIDOS
    if (crearPedidoBtn) {
        crearPedidoBtn.addEventListener('click', openNuevoPedidoModal);
    }
    if (cerrarModalPedidoBtn) {
        cerrarModalPedidoBtn.addEventListener('click', () => modalNuevoPedido.classList.add('hidden'));
    }
    if (addProductoPedidoBtn) {
        addProductoPedidoBtn.addEventListener('click', addProductoAlPedido);
    }
    if (nuevoPedidoForm) {
        nuevoPedidoForm.addEventListener('submit', handleSavePedido);
    }
    if (tablaPedidosContainer) {
        tablaPedidosContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-delete')) {
                const pedidoId = e.target.dataset.id;
                handleDeletePedido(pedidoId);
            }
        });
    }


    // --- LÓGICA DEL MÓDULO DE MESAS (sin cambios) ---
    const mesasContainer = document.querySelector(".mesas-container");
    const modalReserva = document.getElementById("modal-reserva");
    const cerrarModalReserva = document.getElementById("cerrar-modal");
    const reservaForm = document.getElementById("reserva-form");
    const mesaNumeroSpan = document.getElementById("mesa-numero");

    if (mesasContainer && modalReserva && cerrarModalReserva && reservaForm && mesaNumeroSpan) {
        const cantidadMesas = 10;
        let mesasData = Array.from({ length: cantidadMesas }, (_, i) => ({
            numero: i + 1,
            estado: "libre",
            reserva: null
        }));

        function renderMesas() {
            mesasContainer.innerHTML = '';
            mesasData.forEach(data => {
                const mesa = document.createElement("div");
                mesa.classList.add("mesa", data.estado);
                mesa.textContent = data.numero;
                mesa.dataset.numero = data.numero;
                mesa.dataset.estado = data.estado;
                mesasContainer.appendChild(mesa);

                mesa.addEventListener("click", () => {
                    const currentMesa = mesasData.find(m => m.numero == data.numero);
                    if (currentMesa.estado === "libre") {
                        currentMesa.estado = "ocupada";
                    } else if (currentMesa.estado === "ocupada") {
                        currentMesa.estado = "reservada";
                        mesaNumeroSpan.textContent = currentMesa.numero;
                        modalReserva.classList.remove("hidden");
                    } else {
                        currentMesa.estado = "libre";
                        currentMesa.reserva = null;
                    }
                    renderMesas();
                });
            });
        }

        renderMesas();

        reservaForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const mesaNumero = mesaNumeroSpan.textContent;
            const currentMesa = mesasData.find(m => m.numero == mesaNumero);
            const datosReserva = {
                cliente: reservaForm.cliente.value,
                personas: reservaForm.personas.value,
                fecha: reservaForm.fecha.value,
                hora: reservaForm.hora.value,
                mesa: mesaNumero
            };
            currentMesa.reserva = datosReserva;
            alert(`Reserva creada para Mesa ${datosReserva.mesa} ✔`);
            reservaForm.reset();
            modalReserva.classList.add("hidden");
            renderMesas();
        });

        cerrarModalReserva.addEventListener("click", () => {
            const mesaNumero = mesaNumeroSpan.textContent;
            const currentMesa = mesasData.find(m => m.numero == mesaNumero);
            if (currentMesa && currentMesa.estado === "reservada" && !currentMesa.reserva) {
                currentMesa.estado = "libre";
            }
            modalReserva.classList.add("hidden");
            renderMesas();
        });
    }

    
    showModule('welcome');
});