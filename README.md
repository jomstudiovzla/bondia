# 🥞 Papa's Pancakeria - Bon Dia Edition

¡Bienvenido a **Papa's Pancakeria: Bon Dia Edition**! Un simulador de gestión de tiempo en 2D de alto rendimiento desarrollado en **Vanilla JavaScript (ES6), HTML5 Canvas y CSS Moderno**, inspirado en las clásicas mecánicas de Flipline Studios.

Este proyecto ha sido estructurado con una arquitectura limpia, orientada a datos, modular y **completamente ejecutable sin dependencias**.

---

## 🚀 Inicio Rápido (Cómo Jugar)

El juego está diseñado para ejecutarse **directamente desde tu disco local** sin requerir servidores locales, compilación o dependencias complejas (evitando errores de CORS).

1. Abre la carpeta del proyecto `Juego 2/`.
2. Haz **doble clic** en [index.html](file:///Users/macbook/Documents/Antigravity/Bon%20dia/Juego%202/index.html) para abrirlo en cualquier navegador moderno (Chrome, Safari, Firefox, Edge).
3. ¡Haz clic en **JUGAR** en la Partida 1 y sumérgete en la Pancakeria!

---

## 🎮 Loop de Juego y Estaciones

1. **Order Station (Lobby):** Atiende a los clientes icónicos de la saga (Cooper, Prudence, Wally, Papa Louie) que entran con animaciones de rebote y parpadeo de ojos. Toma sus pedidos para colgar sus tickets en el rack superior.
2. **Grill Station (Plancha):** Vierte la masa en los 4 aros de cocción. Observa los medidores de cocción radiales, voltea los pancakes en el momento justo con la espátula (para obtener el dorado perfecto y evitar que se quemen) y colócalos en el plato.
3. **Build Station (Montaje):** Apila tus pancakes cocinados y decóralos con siropes (Arce, Fresa), mantequilla, arándanos, fresas y crema batida. Los ingredientes se calculan espacialmente según la posición del cursor (izquierda, derecha, centro).
4. **Resumen del Día:** Al final del día, tu servicio es calificado bajo tres criterios: Espera (Waiting), Cocción (Grill) y Montaje (Build). ¡Gana propinas en dólares, acumula XP de Rango y desbloquea nuevos toppings y clientes!

---

## 🛠️ Estructura del Proyecto

El código está organizado de manera modular para garantizar la escalabilidad:

```txt
Juego 2/
├── index.html                 # Página de entrada, estructura del DOM y overlays de pantalla
├── style.css                  # Hoja de estilos con animaciones cartoon, botones físicos y glassmorphism
├── README.md                  # Este manual de documentación
└── scripts/
    ├── core/
    │   ├── GameManager.js     # Control del ciclo de juego, bucle frame y grading de órdenes
    │   ├── RankSystem.js      # Gestión de experiencia (XP), niveles y desbloqueos
    │   ├── SaveSystem.js      # Persistencia de slots de partida en localStorage
    │   └── SoundManager.js    # Sintetizador procedural de efectos de sonido (Web Audio API)
    ├── stations/
    │   ├── OrderStation.js    # Cola de espera, lobby interactivo y toma de tickets
    │   ├── GrillStation.js    # Lógica de la plancha, cocción a dos lados y espátulas
    │   └── BuildStation.js    # Lógica de apilado, dispensers laterales y físicas elásticas
    ├── entities/
    │   ├── Ingredients.js     # Diccionario de toppings y fórmulas de renderizado vectorial 2D
    │   ├── Customer.js        # Modelado de clientes (paciencia, visuales, expresiones)
    │   └── Order.js           # Estructura del ticket y algoritmos de generación de recetas
    └── ui/
        └── UIManager.js       # Transiciones CSS, botones HUD y rack interactivo de tickets
```

---

## 🎵 Sintetizador de Audio Procedural Integrado

Para eliminar la carga de archivos de audio externos que puedan fallar en entornos locales, hemos implementado un **Sintetizador en Tiempo Real mediante la Web Audio API** en `SoundManager.js`. Genera ondas analógicas procedimentales en el aire:
- 🛎️ **Campana de Entrada:** Oscilador senoidal armonizado con decaimiento natural de amplitud.
- 🍳 **Siseo de Plancha:** Generador de ruido blanco procesado con filtro pasa-bajos exponencial.
- 🔄 **Espátula (Flip):** Barrido de frecuencia descendente con distorsión para el roce físico.
- 💰 **Caja Registradora:** Timbre metálico agudo acompañado de tintineo de monedas.

---

## ✏️ Guía de Extensibilidad (Añadir Contenido)

### A. Cómo añadir un nuevo Ingrediente (Topping)
Abre `scripts/entities/Ingredients.js` y añade una nueva clave dentro de `Game.Ingredients.ITEMS` con su función de dibujo vectorial Canvas:

```javascript
chocolate_syrup: {
    id: 'chocolate_syrup',
    name: 'Sirope de Chocolate',
    category: 'syrup',
    unlockRank: 4, // Desbloqueado en Rango 4
    color: '#3b2c1b',
    icon: '🍫🍯',
    draw: (ctx, x, y, boundsRadius = 55, scale = 1) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        // Dibuja el sirope de chocolate marrón oscuro...
        ctx.fillStyle = 'rgba(59, 44, 27, 0.9)';
        ctx.strokeStyle = '#1c120c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, boundsRadius * 0.7, boundsRadius * 0.2, 0, 0, Math.PI*2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
}
```

### B. Cómo añadir un nuevo Cliente
Abre `scripts/entities/Customer.js` y añade una nueva clave bajo `Game.Customer.PROFILES` con su diseño vectorial personalizado:

```javascript
penny: {
    name: 'Penny',
    patienceMax: 90,
    tipMultiplier: 1.0,
    color: '#eab308',
    render: (ctx, expr, isBlinking) => {
        // 1. Dibuja hombros con ropa amarilla...
        // 2. Dibuja cabeza y cabello rubio con coletas...
        // 3. Llama a drawFaceDetails(ctx, expr, isBlinking) para los ojos/boca...
    }
}
```

---

## 🌟 Detalles Premium de Pulido Visual
- **Window Daycycle:** El lobby tiene una gran ventana donde el cielo cambia dinámicamente de azul diurno a un degradado atardecer anaranjado/púrpura a medida que el reloj de la tienda avanza hacia las 5:00 PM.
- **Blinking & Breathing:** Los clientes parpadean de forma natural e incrementan su altura en un bucle sinusoidal continuo, imitando la respiración física.
- **Steam Waves & Bubbles:** La plancha de cocción muestra pequeñas columnas de humo/vapor que suben y se desvanecen, además de burbujas en los pancakes raw que disminuyen a medida que la masa se hornea.
- **Save Slots:** Tres ranuras de guardado en local (puedes añadir más slots expandiendo el HTML/JS en un minuto).

---

## 🛠️ Correcciones y Pulidos Recientes (¡Aplicados con Éxito!)

Hemos llevado a cabo un riguroso mantenimiento del código base, corrigiendo múltiples inconsistencias visuales y lógicas para asegurar un gameplay 100% jugable, fluido y libre de errores:

1. **Fijación de la Barra de Estaciones (Bottom Switcher):** Añadida la regla `flex-shrink: 0;` en `style.css` a `#hud-bar` y `#station-bar`. Esto evita que el motor flexbox del navegador colapse la barra inferior a `0px` en pantallas limitadas por la relación de aspecto 16:9, restaurando los botones grandes de cocina al 100% de visibilidad.
2. **Corrección de Sillas y Clientes Submergidos:** Reajustadas las coordenadas de los asientos en `OrderStation.js` de `y: 310` a `y: 260`. Esto permite que los clientes sentados apoyen sus cuerpos perfectamente sobre los cojines de cuero de las sillas (`356`), con sus cabezas e interiores de pecho sobresaliendo por encima del tope de la mesa (`348`), eliminando la extraña flotación por debajo de las mesas.
3. **Bloqueo de Progresión Resuelto (Soft-lock de Nivel):** Corregido un fallo crítico de flujo en `GameManager.js` en `postRankUpProceed()`. Anteriormente, al subir de rango y cerrar la pantalla de "Rango Up", el juego guardaba los datos pero no llamaba a `this.startNextDay()`, congelando la pantalla. Ahora avanza limpiamente al siguiente día de forma automática.
4. **Sincronización del Pool de Clientes (Unlocks):** Unificadas las referencias de claves de clientes entre `SaveSystem.js`, `RankSystem.js` y `Customer.js`. Corregido el nombre de Wally de `'wallace'` a `'wally'` y removidos clientes simulados sin avatar vectorial (Carlo y Penny), previniendo crashes y duplicaciones accidentales del clon de Cooper en rangos avanzados.
5. **Capa Visual de Siropes (Build Layering):** Corregido el orden de apilamiento de ingredientes al dibujar el plato en `BuildStation.js` (`const order = { 'syrup': 1, 'cream': 2, 'butter': 3, 'fruit': 4 }`). Los siropes líquidos planos ahora se posicionan en la base del plato/pancake, y la crema batida esponjosa 3D y las frutas se asientan majestuosamente *sobre* el sirope en lugar de verse cortados por este.
6. **Limpieza del Plato en Cocina (Plated Pancakes Reset):** Vinculada la limpieza de la cola visual de pancakes de la plancha `GrillStation.platedPancakes = [];` directamente al evento `deliverOrder()`. Ahora, al entregar una pila de pancakes terminada, el indicador de plato acumulado en la plancha se reinicia a cero, evitando la superposición de datos de clientes previos.
