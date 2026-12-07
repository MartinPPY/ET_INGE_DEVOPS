# Código de Conducta (`CODE_OF_CONDUCT.md`)

## 1. Nuestro Compromiso

Como miembros, contribuyentes y responsables de este proyecto, nos comprometemos a hacer de la participación en el desarrollo una experiencia respetuosa, profesional, inclusiva y libre de acoso para todas las personas, independientemente de su nivel de experiencia, rol, identidad, origen o características personales.

Nos comprometemos a actuar e interactuar de manera que fomentemos una cultura de colaboración sana, abierta y enfocada en la mejora continua del software y del equipo.

---

## 2. Estándares de Comportamiento

### Comportamientos que fomentan un entorno positivo
- Utilizar un lenguaje respetuoso, claro, profesional e inclusivo.
- Aceptar y ofrecer **críticas constructivas** con empatía y disposición para aprender.
- Asumir responsabilidad por nuestros errores, pedir disculpas cuando corresponda y aprender de la experiencia.
- Priorizar el bienestar del equipo, la estabilidad del proyecto y la calidad del trabajo común.
- Compartir conocimiento y ayudar a otros integrantes a resolver bloqueos técnicos.

### Comportamientos inaceptables
- Comentarios ofensivos, despectivos, burlas o ataques personales (públicos o privados).
- Acoso, intimidación o conductas que generen un ambiente hostil.
- Descalificación basada en el nivel de experiencia técnica de otro colaborador.
- Sabotaje deliberado al repositorio, al historial de Git o a los pipelines de integración.
- Publicación de información privada o sensible de otros miembros sin consentimiento explícito.
- Cualquier conducta razonablemente considerada inapropiada en un entorno profesional.

---

## 3. Convivencia en la Estrategia de Branching y Revisiones de Código

Dado que el proyecto opera bajo **Trunk-Based Development**, la colaboración fluida y la confianza mutua son fundamentales para mantener `main` estable y avanzar con rapidez. Todas las personas deben respetar las siguientes normas de convivencia técnica:

### 3.1 Revisiones de Código (Code Reviews)
- **Critica el código, nunca a la persona:** Enfoca los comentarios en el diseño, la legibilidad, la seguridad y los requisitos técnicos, no en quien escribió el código.
- **Sé específico y constructivo:** Explica el motivo de una observación y, cuando sea posible, sugiere una alternativa concreta. Diferencia claramente entre correcciones obligatorias y sugerencias menores (*nitpicks*).
- **Revisa con agilidad:** En Trunk-Based Development, las ramas deben vivir poco tiempo; demorar revisiones innecesariamente bloquea al equipo y genera conflictos de integración.
- **Recibe el feedback con apertura:** Las revisiones existen para mejorar el producto y compartir contexto, no para juzgar el desempeño individual.

### 3.2 Respeto por la Rama Principal (`main`) y el Pipeline
- **No omitas controles de calidad:** No realices pushes directos a `main`, no fuerces el historial (`git push --force`) sobre la rama principal y no fusiones cambios si el pipeline automatizado de pruebas ha fallado.
- **Mantén tus cambios pequeños y claros:** Evita abrir Pull Requests masivos sin coordinación previa; facilita el trabajo de quienes revisan tu código respetando las convenciones de `CONTRIBUTING.md`.
- **Comunicación ante bloqueos:** Si detectas conflictos o dependencias con el trabajo de otra persona, comunícalo oportunamente para coordinar la integración.

### 3.3 Cultura sin Culpas (*Blameless Culture*) ante Incidentes
- Si una integración rompe `main` o falla un despliegue, el equipo actuará sin buscar culpables personales.
- La prioridad será **restaurar la estabilidad** rápidamente (por ejemplo, mediante `git revert` o un `hotfix`), identificar la causa raíz en el proceso o en las pruebas automatizadas y documentar el aprendizaje para evitar que vuelva a ocurrir.

---

## 4. Responsabilidades de los Mantenedores

Los mantenedores y líderes técnicos del proyecto son responsables de:
- Aclarar y hacer cumplir estos estándares de comportamiento de manera justa y consistente.
- Tomar acciones correctivas ante conductas inaceptables en Pull Requests, issues, commits o canales de comunicación del proyecto.
- Editar, rechazar o eliminar comentarios, commits o contribuciones que no cumplan con este Código de Conducta, comunicando los motivos de forma transparente cuando sea apropiado.

---

## 5. Alcance

Este Código de Conducta aplica en todos los espacios vinculados al proyecto, incluyendo:
- Ramas, mensajes de commit, Pull Requests, revisiones de código e *issues*.
- Documentación del repositorio y registros de cambios.
- Canales de comunicación del equipo, reuniones técnicas y cualquier espacio donde se represente al proyecto.

---

## 6. Reporte y Aplicación

Los comportamientos abusivos, de acoso o que incumplan este Código de Conducta pueden reportarse directamente a los responsables o mantenedores del proyecto. Todos los reportes serán revisados con confidencialidad y respeto hacia quien reporta.

Según la gravedad o reiteración del incidente, las medidas pueden incluir:
1. **Corrección:** Advertencia privada aclarando el incumplimiento y el comportamiento esperado.
2. **Advertencia formal:** Notificación oficial por incumplimiento reiterado o conducta grave.
3. **Suspensión temporal:** Restricción temporal de permisos de contribución o interacción en el repositorio.
4. **Exclusión permanente:** Revocación definitiva del acceso y participación en el proyecto.

---

## 7. Atribución

Este Código de Conducta está adaptado del [Contributor Covenant, versión 2.1](https://www.contributor-covenant.org/es/version/2/1/code_of_conduct/), complementado con buenas prácticas de colaboración para flujos de **Trunk-Based Development**.
