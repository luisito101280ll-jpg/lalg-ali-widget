# ALI v3 · Asistente de diagnóstico de LALG Producciones

Widget de chat guiado que recoge un diagnóstico de negocio con consentimiento RGPD y lo envía a un webhook (Zapier/Make) + email/WhatsApp.

## Instalación en Webador
1. Borra los dos bloques de código antiguos de ALI.
2. En **Ajustes → Código personalizado → antes de `</body>`** (o en un bloque HTML de /diagnostico) pega:

```html
<script src="https://cdn.jsdelivr.net/gh/luisito101280ll-jpg/lalg-ali-widget@v3.0.0/ali.js" defer
  data-email="hola@lalgproducciones2025.com"
  data-whatsapp="34649056055"
  data-webhook="URL_DE_TU_WEBHOOK_DE_ZAPIER"
  data-privacy-url="/politica-de-privacidad"
  data-responsable="LALG Producciones"></script>
```

> Si no se publica en GitHub, pega en su lugar `<script>` + el contenido de `ali.js` + `</script>` y añade los `data-*` cambiando `document.currentScript` por los valores directamente en `CONFIG`.

## Opciones (`data-*`)
| Atributo | Por defecto |
|---|---|
| `data-email` | hola@lalgproducciones2025.com |
| `data-whatsapp` | 34649056055 |
| `data-webhook` | vacío (no envía) |
| `data-privacy-url` | /politica-de-privacidad |
| `data-responsable` | LALG Producciones |
| `data-color` / `data-color-dark` | #D4AF37 / #1a1a1a |
| `data-autoopen-path` | `\/diagnostico\/?$` |
| `data-autoopen-delay` | 6000 ms |

## Campos que llegan al webhook
nombre, email, telefono, ciudad, negocio, objetivo, bloqueo, gestion, canal_preferido, modo_diagnostico, presupuesto, canales_actuales, problema_principal, prioridad, tiene_web, consentimiento, consentimiento_fecha, politica_privacidad, timestamp, utm_source, utm_campaign, page_url.

## Prueba local
`npx serve .` (o cualquier servidor estático) y abre `/diagnostico/`
