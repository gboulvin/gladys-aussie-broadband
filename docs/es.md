# Aussie Broadband

Internet de Aussie Broadband: consumo de datos y cuota

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Aussie Broadband** y pulse **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e introduzca su usuario y contraseña de **My Aussie** (los de my.aussiebroadband.com.au) y guarde. **Probar la conexión** comprueba el acceso. El intervalo de actualización es de 15 minutos por defecto. Su contraseña permanece en Gladys y solo se envía a Aussie Broadband. El servicio solo existe en Australia.

## Uso

Abra la pestaña **Descubrimiento**: cada servicio de banda ancha de su cuenta (NBN, fibra...) se ofrece como dispositivo. Añádalo para obtener los sensores: datos usados, descargados, subidos, restantes, cuota usada (%) y días hasta el reinicio. Las líneas móviles y telefónicas no están cubiertas. El consumo es el del portal My Aussie, no en tiempo real. Los planes ilimitados no tienen cuota restante.

## Escenas y paneles

- **Disparador** _Umbral de cuota de datos alcanzado_: se dispara cuando un servicio supera el 80, 90 o 100 % de su cuota (filtro por servicio y umbral; variables: umbral, porcentaje usado, GB restantes).
- **Disparador** _Nuevo periodo de consumo_: se dispara cuando el contador se reinicia para un nuevo periodo.
- **Acción** _Actualizar el consumo de datos_: lee el consumo ahora y devuelve los GB usados, restantes y el porcentaje usado.
- **Widget** _Consumo de datos_: indicador de cuota, datos usados y restantes, días hasta el reinicio y botón de actualizar. Elija el servicio en los ajustes del widget.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-aussie-broadband/issues).
