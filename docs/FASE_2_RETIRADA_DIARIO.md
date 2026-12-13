# Retirada de Diario Emo · 13 de diciembre de 2026

Base verificada en GitHub y en una copia limpia de master, db893735321b7d5aec253e4b3715a2162c8f24fa.
La fase 2 del plan de 14 fases sustituye a la fase 4 del documento histórico de julio.

## Contrato de migración

- Al arrancar y al restaurar, se quita la clave emoplay:diaryEntries. La copia local previa a la importación
  (emoplay:progressImportBackup:last) conserva el resto de sus campos. Solo se descarta la copia dañada que contiene
  la clave retirada y que no puede interpretarse como JSON. Ante un fallo de acceso, se devuelve false y se
  reintenta en el siguiente arranque. No se registra el contenido.
- Las copias 1 y 2 siguen siendo válidas. Las entradas se descartan al leer el archivo y no se incluyen en el
  resumen, el respaldo de recuperación, la restauración ni la exportación. Se sigue exportando la versión 2.
- La limpieza solo alcanza cada perfil y origen que ejecute la versión nueva con acceso al almacenamiento.
  Los archivos descargados, otros dispositivos y pestañas antiguas quedan fuera del alcance de la migración.
  Cerrar las versiones antiguas antes de actualizar. Restaurar el código anterior no recupera lo borrado.
- No se cambia el catálogo, la puntuación, el acceso a las islas ni el formato del Faro. El texto opcional
  del Faro y las respuestas abiertas siguen pudiendo aparecer en las copias. Antes de un piloto real hay que
  decidir cómo minimizar estos datos y revisar la conservación de los informes.

## Verificación

Usar Node 24, npm ci, npm run test:challenge-scoring, npm run test:love-finale,
npm run test:progress-transfer, npm run test:islands y npm run build.
La prueba de transferencia incluye clave dañada, migración repetida, almacenamiento bloqueado, v1/v2 y
conservación de datos ajenos. La prueba de islas recorre todo el orden, valida las imágenes de las 102 páginas,
los 138 identificadores y las condiciones de acceso a los dos minijuegos y al Faro.

Verificación adicional sobre la compilación en un DOM simulado con almacenamiento ficticio, sin dependencias
nuevas en el proyecto. Abrir Inicio, panel y Perfil. Recorrer los 17 cuentos desde el mapa y completar los seis
capítulos del Faro omitiendo el mensaje. Comprobar 425 puntos antes del Faro y 475 tras acceder dos veces al
refugio. No equivale a una sesión con alumnado ni cubre todas las combinaciones de retos y minijuegos.
