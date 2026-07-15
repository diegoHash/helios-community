# Helios Community PWA

PWA responsive para propietarios y administradores, construida con React, TypeScript y Vite. Utiliza Open Sans, blanco predominante, azul oscuro y detalles dorados. El componente `Logo` de `src/App.tsx` contiene un marcador reemplazable cuando se entregue el logo final.

## Uso

```bash
npm install
npm run dev
```

Copiar `.env.example` a `.env` y apuntar `VITE_API_URL` a la API. En la pantalla de acceso hay vistas de demostración de propietario y administrador que no escriben datos reales. El acceso con correo/contraseña sí usa la API.

## Validación

- `npm run build`: TypeScript, bundle de producción y service worker.
- `npm run lint`: análisis estático.

La PWA incluye registro de dos pasos, estados KYC, dashboard y votación por inmueble, historial, revisión administrativa, constructor de cartas, programación, modo de voto y dashboard de resultados.
