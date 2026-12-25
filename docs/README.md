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
- [Visión general de Moni](product/vision.md)
- [Alcance y backlog del módulo de deudas](product/debt-module-scope.md)
- [Alcance de MVP-01: registro y consulta de deudas](product/debt-mvp-01-scope.md)

### Requisitos
- [Especificación funcional general del módulo de deudas](specs/debt-management.md)
- [Catálogo de escenarios de deudas y pagos](specs/debt-scenarios.md)
- [Especificación funcional de MVP-01](specs/debt-mvp-01.md)
- [Criterios de aceptación de MVP-01](specs/debt-mvp-01-acceptance.md)
- [MVP-02: abonos a deudas](specs/debt-mvp-02-payments.md)

### Arquitectura
- [Diseño conceptual del dominio de deudas](architecture/debt-domain-design.md)
- [Extensibilidad y preparación para futuras capacidades](architecture/debt-extensibility.md)
- [Catálogo de acreedores: fuentes y actualización](creditor-catalog.md)

### Desarrollo
- [Entorno de pruebas](testing.md)

### Decisiones
- [ADR-0003: alcance y principios del módulo de deudas](decisions/0003-debt-module-scope.md)
- [ADR-0004: alcance de registro y consulta de deudas — MVP-01](decisions/0004-debt-mvp-01.md)
- [ADR-0005: stack del frontend](decisions/0005-frontend-stack.md)
- [ADR-0006: catálogo de acreedores y borrado de deudas](decisions/0006-debt-persistence.md)
- [ADR-0007: usuario local sin inicio de sesión](decisions/0007-local-user.md)
- [ADR-0008: aislamiento de la base de datos de pruebas](decisions/0008-test-database-isolation.md)
- [ADR-0009: abonos a deudas](decisions/0009-debt-payments.md)

### Planificación
- [Roadmap general](roadmap.md)
- [Roadmap de implementación del módulo de deudas](planning/debt-module-roadmap.md)


## Precedencia documental de MVP-01

Para implementar o validar MVP-01, prevalecen los siguientes documentos:

1. `decisions/0004-debt-mvp-01.md`: decisión aprobada de alcance.
2. `product/debt-mvp-01-scope.md`: alcance funcional de la entrega.
3. `specs/debt-mvp-01.md`: requisitos funcionales.
4. `specs/debt-mvp-01-acceptance.md`: criterios de aceptación.

El backlog, la especificación general, los escenarios y los documentos de arquitectura describen el módulo en su conjunto y sus posibles extensiones. No autorizan por sí mismos funcionalidades excluidas de MVP-01.

Si existe una contradicción, no debe resolverse ampliando el alcance por inferencia. Se debe detener la implementación del punto afectado y solicitar una decisión explícita del responsable de producto.

## Cómo mantener estos documentos

1. Antes de implementar una funcionalidad no trivial, revisar la especificación y sus escenarios.
2. Registrar cambios de alcance y decisiones arquitectónicas; no convertir una propuesta en requisito sin aprobación.
3. Si cambia una decisión aprobada, actualizar primero el documento correspondiente y registrar el motivo.
4. Mantener enlaces, prioridades y criterios de aceptación consistentes entre backlog, especificación y arquitectura.
5. No documentar como implementado lo que solo está planeado o diseñado.
6. Las extensiones futuras deben tener puntos de extensión razonables, pero no justificar abstracciones genéricas sin un caso concreto.

## Estado de MVP-01

MVP-01 tiene alcance funcional y criterios de aceptación aprobados. La API y la pantalla están implementadas.
