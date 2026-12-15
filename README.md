# Helios Community PWA

PWA responsive para propietarios y administradores, construida con React, TypeScript y Vite. Utiliza Open Sans, blanco predominante, azul oscuro y detalles dorados. El componente `Logo` de `src/App.tsx` contiene un marcador reemplazable cuando se entregue el logo final.

## Uso

```bash
npm install
npm run dev
```

Copiar `.env.example` a `.env` y apuntar `VITE_API_URL` a la API. En la pantalla de acceso hay vistas de demostraciÃ³n de propietario y administrador que no escriben datos reales. El acceso con correo/contraseÃ±a sÃ­ usa la API.

## ValidaciÃ³n

- `npm run build`: TypeScript, bundle de producciÃ³n y service worker.
- `npm run lint`: anÃ¡lisis estÃ¡tico.

La PWA incluye registro de dos pasos, estados KYC, dashboard y votaciÃ³n por inmueble, historial, revisiÃ³n administrativa, constructor de cartas, programaciÃ³n, modo de voto y dashboard de resultados.


## Sesiones y contenedor

El contenedor sirve la aplicación en el puerto 8080. GitHub Actions construye y publica imágenes con el SHA del commit y la etiqueta latest.

Los tokens de acceso viven en memoria. Al recargar, la aplicación solicita una renovación mediante la cookie HttpOnly del servidor. La integración central se habilita durante la compilación con `VITE_SESSION_URL`. Define también `VITE_API_URL` con la ruta pública de Community, terminada en `/v1`. Estas dos variables se configuran como variables del repositorio para el flujo de publicación. No contienen secretos.

Antes de activar las variables, despliega la API de Community con el adaptador de sesiones compartidas, vincula los perfiles con sus identidades de Super Admin y registra el origen de la aplicación en Session Service. Consulta `SESSION-MIGRATION.md` en el repositorio de la API. Verifica el acceso y la renovación en el dominio HTTPS real.

Para construir localmente con Docker:

~~~bash
docker build --build-arg VITE_API_URL=https://gateway.example/helios/community/v1 --build-arg VITE_SESSION_URL=https://gateway.example/api/v1/session -t helios-community .
docker run --rm -p 127.0.0.1:8080:8080 helios-community
~~~

Sustituye el dominio y la ruta de ejemplo por los configurados para tu entorno. La imagen usa los valores de compilación.
