# Documentación de Moni

Esta carpeta es la fuente documental del producto, sus requisitos, arquitectura, decisiones y planificación. La documentación versionada en el repositorio prevalece sobre resúmenes de conversaciones, notas externas o instrucciones inferidas por agentes.

## Principios de documentación

- **Aprobado**: decisión explícita del responsable de producto.
- **Propuesta**: recomendación pendiente de aprobación; no autoriza implementación.
- **Pendiente**: requiere definición adicional.
- **Pospuesto**: se reconoce como capacidad futura, pero no forma parte del alcance actual.
- **Implementado**: existe en el código y fue verificado. Una decisión aprobada no implica que esté implementada.

Cada requisito debe tener prioridad, complejidad estimada, justificación, dependencias y criterios de aceptación. La prioridad y complejidad son estimaciones de planificación, no compromisos de fecha.

## Documentos

### Producto
- [Alcance y backlog del módulo de deudas](product/debt-module-scope.md)

### Requisitos
- [Especificación funcional del módulo de deudas](specs/debt-management.md)
- [Catálogo de escenarios de deudas y pagos](specs/debt-scenarios.md)

### Arquitectura
- [Diseño conceptual del dominio de deudas](architecture/debt-domain-design.md)
- [Extensibilidad y preparación para futuras capacidades](architecture/debt-extensibility.md)

### Decisiones
- [ADR-0003: alcance y principios del módulo de deudas](decisions/0003-debt-module-scope.md)

### Planificación
- [Roadmap de implementación del módulo de deudas](planning/debt-module-roadmap.md)

## Cómo mantener estos documentos

1. Antes de implementar una funcionalidad no trivial, revisar la especificación y sus escenarios.
2. Registrar cambios de alcance y decisiones arquitectónicas; no convertir una propuesta en requisito sin aprobación.
3. Si cambia una decisión aprobada, actualizar primero el documento correspondiente y registrar el motivo.
4. Mantener enlaces, prioridades y criterios de aceptación consistentes entre backlog, especificación y arquitectura.
5. No documentar como implementado lo que solo está planeado o diseñado.
6. Las extensiones futuras deben tener puntos de extensión razonables, pero no justificar abstracciones genéricas sin un caso concreto.

## Estado de esta entrega

Esta documentación consolida decisiones conversadas y aprobadas sobre el módulo de deudas y propone una priorización para el MVP. Las prioridades de implementación son una recomendación que el responsable de producto debe validar. No modifica el código ni afirma que las funcionalidades estén implementadas.
