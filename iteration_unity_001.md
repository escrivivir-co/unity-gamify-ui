# Iteración Unity-001: Creación de unity-gamify-ui package

## Estado del Progreso
- [x] Fase 1: De dónde venimos
- [ ] Fase 2: Dónde queremos ir  
- [ ] Fase 3: Opciones para ir
- [ ] Fase 4: Vamos (Ejecución)
- [ ] Fase 5: A dónde hemos llegado

---

## Fase 1: De dónde venimos

### Contexto previo
- Tenemos un ecosistema funcional con:
  - `blockly-gamify-ui`: App Angular para editor visual Blockly
  - `BlocklyGamificationUI.ts`: Integración con MultiUIGameManager
  - `aleph-unity-bot`: Driver Unity C# para AlephScript
  - `GamificationUI.ts` y `MultiUIGameManager.ts`: Sistema de UIs gamificadas

### Limitaciones identificadas
- No existe integración entre Unity WebGL y el sistema de gamificación
- Unity exports necesitan un "player" web que actúe como bridge
- Falta comunicación bidireccional Unity ↔ Angular ↔ Socket.IO

### Fundamentos
- Patrón AlephScriptClient con tres canales (app, sys, ui) ya implementado
- Sistema de orquestación con RxJS funcional
- Arquitectura de GamificationUI extensible

## Fase 2: Dónde queremos ir

### Objetivo principal
Crear `unity-gamify-ui` package que permita:
1. Cargar proyectos Unity WebGL exportados
2. Comunicación bidireccional Unity ↔ Angular
3. Integración con sistema de gamificación AlephScript
4. Bridge entre Unity y orchestrator.ts via socket.io

### Criterios de éxito
- [ ] Unity WebGL se carga correctamente en iframe/container
- [ ] Comunicación JS ↔ Unity funcional (SendMessage/jslib)
- [ ] UnityGamificationUI extiende GamificationUI correctamente  
- [ ] Integración con MultiUIGameManager sin conflictos
- [ ] Mensajes AlephScript fluyen: Unity → Angular → Socket.IO → Exterior

### Impacto esperado
- Unity games como interfaces gamificadas en el ecosistema
- Expansión de casos de uso más allá de visual programming
- Reutilización completa de infraestructura existente

## Fase 3: Opciones para ir

### Opción A: Clon directo de blockly-gamify-ui
**Ventajas:**
- Rápida implementación
- Estructura conocida y probada
- Mínimo riesgo técnico

**Riesgos:**
- Puede heredar complejidad innecesaria de Blockly
- Menos optimizado para Unity específicamente

### Opción B: Implementación minimalista desde cero
**Ventajas:**
- Solo componentes necesarios para Unity
- Más limpio y mantenible

**Riesgos:**
- Más tiempo de desarrollo
- Posibles gaps en funcionalidad

### Opción C: Híbrida - Clonar y simplificar
**Ventajas:**
- Base sólida + optimización Unity
- Balance tiempo/calidad

**Riesgos:**
- Complejidad intermedia

### Decisión final: Opción A - Clon directo
- Menor riesgo de romper integraciones existentes
- Velocidad de implementación prioritaria
- Refactorización posterior si es necesario

## Fase 4: Vamos (Ejecución)

### 4.1 Análisis de estructura blockly-gamify-ui
- [ ] Revisar package.json y dependencias
- [ ] Mapear componentes Angular críticos
- [ ] Identificar puntos de integración con Blockly a reemplazar

### 4.2 Crear estructura unity-gamify-ui
- [ ] Copiar base de blockly-gamify-ui
- [ ] Renombrar referencias blockly → unity
- [ ] Adaptar package.json y configuraciones

### 4.3 Componentes Unity específicos
- [ ] UnityPlayerComponent: Container para WebGL
- [ ] UnityBridge: Comunicación JS ↔ Unity
- [ ] UnityProjectLoader: Gestión de carga de builds

### 4.4 Integración con GamificationUI
- [ ] UnityGamificationUI extends GamificationUI
- [ ] Integración con MultiUIGameManager
- [ ] Testing con orchestrator.ts

### 4.5 Pruebas rápidas
- [ ] Carga básica de Unity WebGL
- [ ] Comunicación bidireccional
- [ ] Flujo completo de mensajes

## Fase 5: A dónde hemos llegado
*[Será completado durante la ejecución]*

---

## Metadatos
- Fecha Inicio: 2025-09-05
- Fecha Fin: TBD
- Responsable: GitHub Copilot
- Estado: En Progreso - Fase 1 Completada
- Confianza: 8/10

## Checklist de Archivos a Crear/Modificar

### Estructura del Package
- [ ] `/packages/unity-gamify-ui/package.json`
- [ ] `/packages/unity-gamify-ui/angular.json` 
- [ ] `/packages/unity-gamify-ui/src/app/app.component.ts`

### Componentes Angular
- [ ] `unity-player/unity-player.component.ts`
- [ ] `unity-bridge/unity-bridge.service.ts`
- [ ] `project-loader/project-loader.service.ts`

### Integración con Core
- [ ] `UnityGamificationUI.ts` (en state-machine-mcp-driver)
- [ ] Actualización de `MultiUIGameManager.ts`

### Testing y Ejemplos  
- [ ] Unity WebGL de ejemplo
- [ ] Tests de integración
- [ ] Documentación README
