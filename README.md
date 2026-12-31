# Comedor de campamento

Demo de control de comidas en un campamento minero: quién comió, en qué servicio y de qué empresa es,
para que cada contratista pague lo suyo. **Empresas, personas y cifras son inventadas.**

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · MySQL 8.4 · Vitest · GitHub Actions

## Probarla

```
npm install
npm run local
```

Abre en http://localhost:3100. No hace falta instalar MySQL: el script descarga uno efímero y carga datos.
Usuarios: `supervisor@demo.test` y `operador@demo.test`, clave `demo-local`. Credenciales: 10001 a 10072.

| Comando | Qué hace |
|---|---|
| `npm test` | Pruebas de reglas y pruebas contra un MySQL real |
| `npm run lint` · `npm run tipos` · `npm run build` | Lo mismo que corre el CI |
| `npm run base:preparar` | Crea tablas y datos en `DATABASE_URL`. **Borra lo que haya**; exige `MODO_DEMO=1` |

## Decisiones

- **La regla «una comida por persona y servicio» es una clave única de MySQL.** Se inserta sin consultar
  antes. Si dos terminales leen la misma credencial a la vez, la base acepta una; hay una prueba con diez
  lecturas simultáneas.
- **La fecha es la del campamento, no la del servidor.** En UTC, una cena de las 22:30 ya es del día siguiente.
- **El permiso se revisa en cada página, acción y API.** Una Server Action es un POST público: esconder el
  botón no protege nada. Por eso no hay autorización en `proxy.ts`.
- **El rol se lee de la base en cada pedido.** La cookie firmada solo lleva el id: desactivar a alguien corta
  su sesión al instante.
- **Las pantallas son Server Components.** Solo son de cliente el login, la terminal y el refresco.
- **La terminal no usa `<form action>`.** React 19 reinicia el formulario después de la acción y desmarcaba el
  servicio elegido: la persona siguiente quedaba anotada en otra comida.
- **`/api/salud` consulta una tabla real**, así un despliegue sin esquema da 503.

## Límites conocidos

- El bloqueo por intentos usa `x-forwarded-for`: es confiable en Vercel, no detrás de cualquier proxy.
- El tablero se actualiza cada 15 segundos, no al instante.
- No hay corrección ni anulación de un registro.

## Publicarla

Base en TiDB Cloud Starter y app en Vercel, las dos en São Paulo.

1. Crear la instancia en TiDB Cloud y copiar host, usuario y contraseña.
2. `npm run nube`: corre las pruebas de base contra TiDB, carga la demo y escribe `.env.vercel` (ignorado por Git).
3. Importar el repo en Vercel y cargar `.env.vercel` solo en Production.

El cron de `vercel.json` repone los datos todos los días. TiDB es compatible con MySQL, pero no es MySQL: por eso
las mismas pruebas corren contra los dos.
