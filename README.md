# LapizIA Software GitHub

Carpeta lista para subir a GitHub Pages.

## Archivos principales

- `index.html`: app web instalable.
- `app.js`: conexion BLE, recepcion de imagen, llamada a OpenAI y envio `ANS:<letra>` al ESP32.
- `manifest.json`: configuracion PWA.
- `sw.js`: cache offline basico.
- `icon-192.png`, `icon-512.png`, `icon-maskable.png`: iconos de instalacion.
- `DOCUMENTACION.md`: guia completa.

## Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub.
2. Sube todos estos archivos en la raiz del repositorio.
3. En GitHub abre `Settings > Pages`.
4. En `Build and deployment`, selecciona `Deploy from a branch`.
5. Selecciona rama `main` y carpeta `/root`.
6. Guarda y espera el enlace de GitHub Pages.

El enlace queda parecido a:

```text
https://TU-USUARIO.github.io/NOMBRE-REPOSITORIO/
```

## Usar en Android

1. Abre el enlace en Chrome o Edge.
2. Pega tu OpenAI API key en el campo de la app.
3. Toca `CONECTAR LAPIZ`.
4. Elige `LapizIA`.
5. Presiona el boton fisico del ESP32.

La app recibe la foto, consulta OpenAI, muestra `A/B/C/D` y envia `ANS:<letra>` al ESP32 para la OLED.

## Importante

La API key no esta escrita en el codigo. Si activas `Recordar API key`, se guarda solo en el navegador de ese dispositivo.
