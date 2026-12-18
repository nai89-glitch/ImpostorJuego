# Impostor online

Juego del impostor para jugar con amigos, cada uno desde su PC.
Mientras juegan en Discord, escriben su palabra acá y aparece en la pantalla de todos.

## Probarlo en tu PC

1. Instalá Node.js (versión LTS) desde https://nodejs.org
2. Abrí una terminal dentro de esta carpeta.
3. Corré `npm install`
4. (Opcional) Corré `npm run cards` para bajar las imágenes de las cartas de Yu-Gi-Oh!.
   Tarda un par de minutos. Si no lo corrés, las cartas salen solo con el nombre.
5. Corré `npm start`
6. Abrí http://localhost:3000 en dos pestañas y probá una ronda.

## Subirlo para que entren tus amigos (gratis)

1. Creá una cuenta en https://github.com y un repositorio nuevo llamado `impostor-online`.
2. En la terminal, dentro de esta carpeta:
   ```
   git init
   git add .
   git commit -m "impostor online"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/impostor-online.git
   git push -u origin main
   ```
   Si corriste `npm run cards`, las imágenes se suben junto con todo lo demás.
3. Creá una cuenta en https://render.com y elegí New → Web Service.
4. Conectá tu cuenta de GitHub y elegí el repositorio `impostor-online`.
5. Completá:
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `node server.js`
   - Instance Type: Free
6. Apretá Create Web Service. Cuando termine, Render te da un link tipo `https://impostor-online-xxxx.onrender.com`.
7. Abrí ese link, creá una sala y pasales el link de la sala por Discord.

## Cosas a tener en cuenta

- El plan gratis de Render duerme el servidor después de 15 minutos sin uso.
  La primera carga después de dormir tarda cerca de 1 minuto. Abrí la página un rato antes de jugar.
- Para que no se duerma: creá una cuenta gratis en https://uptimerobot.com y agregá un monitor
  que consulte `https://TU-LINK.onrender.com/health` cada 5 minutos.
- Las partidas viven en la memoria del servidor. Si Render reinicia el servidor, se pierde la sala.
- Para cambiar las temáticas o agregar opciones, editá `themes.js`.
- Las imágenes de cartas son de Konami. Usalas solo para jugar entre amigos.

## Cómo se juega

1. Uno crea la sala y elige la temática. Los demás entran con el link o el código de 4 letras.
2. El host aprieta Empezar. Cada uno da vuelta su carta: todos ven lo mismo menos el impostor, que solo ve la temática.
3. Por turnos, cada uno escribe una palabra relacionada sin regalar la carta.
4. El host elige otra vuelta de palabras o pasar a votar.
5. Todos votan. Si atrapan al impostor, los demás suman 1 punto. Si se salva, él suma 2.
