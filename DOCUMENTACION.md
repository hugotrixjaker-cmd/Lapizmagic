# Documentacion LapizIA

## Requisitos

- Celular Android con Chrome o Edge.
- GitHub Pages activado para servir la app por HTTPS.
- ESP32 con firmware BLE compatible.
- OpenAI API key pegada manualmente en la app.

## Firmware compatible

Usa el firmware:

```text
firmware/lapiz_ble_oled/lapiz_ble_oled.ino
```

Debe anunciar BLE con:

```text
Nombre: LapizIA
SERVICE_UUID: 4fafc201-1fb5-459e-8fcc-c5c9c331914b
CHAR_UUID: beb5483e-36e1-4688-b7f5-ea07361b26a8
```

La caracteristica BLE debe tener:

```text
READ
NOTIFY
WRITE
WRITE_NR
```

## Flujo del software

1. El celular abre `index.html`.
2. El usuario pega la API key.
3. La app conecta por Web Bluetooth al dispositivo `LapizIA`.
4. El ESP32 envia:

```text
START:<cantidad_de_chunks>
chunk base64 1
chunk base64 2
...
END
```

5. La app une los chunks.
6. La app envia la imagen a OpenAI con `detail: low` para reducir consumo.
7. La app extrae la primera letra `A`, `B`, `C` o `D`.
8. La app muestra la letra en pantalla.
9. La app escribe por BLE:

```text
ANS:A
```

10. El ESP32 muestra la letra en la OLED.

## API key

La app tiene un campo para pegar la API key cuando se usa. No se incluye ninguna clave dentro de los archivos.

Si marcas `Recordar API key`, la clave se guarda en `localStorage` solo en ese navegador. Puedes borrarla con `Borrar clave guardada`.

## Modelo

La app trae estas opciones:

- `gpt-5-mini`
- `gpt-5-nano`
- `gpt-4.1-mini`
- `gpt-4o-mini`

Para ahorrar, prueba primero con `gpt-5-nano`. Si la lectura de imagen falla mucho, usa `gpt-5-mini`.

## Problemas comunes

### No aparece LapizIA

- Verifica que el ESP32 este encendido.
- Verifica que el firmware anuncie el nombre `LapizIA`.
- Reinicia Bluetooth del celular.
- Asegurate de usar Chrome/Edge en Android.

### Error de API

- Verifica que la API key este activa.
- Verifica saldo/creditos en OpenAI.
- Prueba otro modelo en el selector.

### La OLED no muestra la letra

- Verifica que el firmware tenga `PROPERTY_WRITE` y `PROPERTY_WRITE_NR`.
- Prueba los botones `A/B/C/D` en la app.
- Revisa SDA/SCL y direccion I2C `0x3C`.

### GitHub Pages no instala la app

- Abre la URL HTTPS de Pages, no el archivo local.
- Espera unos minutos tras activar Pages.
- En Android usa el menu del navegador y toca `Agregar a pantalla principal`.
