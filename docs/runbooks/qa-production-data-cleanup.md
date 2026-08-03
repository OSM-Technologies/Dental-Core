# Runbook de limpieza de datos QA (B29/B30)

Este procedimiento es deliberadamente manual y no forma parte de una migración ni del seed. Nunca elimina filas por un nombre genérico: primero identifica IDs exactos, muestra todas sus relaciones y exige un backup confirmado.

## 1. Preparación y backup

1. Abrir una ventana de mantenimiento y detener escrituras de usuarios.
2. Confirmar la clínica objetivo por `id`, nombre y dominio; no asumir que solo existe una clínica.
3. Crear un backup verificable antes de continuar:

   ```bash
   pg_dump --format=custom --file=dentalcore-before-qa-cleanup.dump "$DATABASE_URL"
   pg_restore --list dentalcore-before-qa-cleanup.dump
   ```

4. Guardar el checksum y la ubicación protegida del backup en el ticket de cambio.

### Registro obligatorio en el ticket

Antes de ejecutar cualquier `DELETE`, completar y someter a revisión este registro. No pegar `DATABASE_URL`, contraseñas ni otros secretos.

| Evidencia | Valor requerido |
| --- | --- |
| Ticket / motivo | Identificador y descripción de B29/B30 |
| Ambiente | Host lógico y base objetivo, sin credenciales |
| Clínica | `id`, nombre y dominio verificados |
| Ventana | Inicio, fin y responsable de detener escrituras |
| Backup | Ruta protegida, checksum, tamaño y resultado de `pg_restore --list` |
| Operador | Nombre y hora de ejecución |
| Revisor | Segunda persona y aprobación explícita |
| Transacción de ensayo | Hora, IDs y resultado del `ROLLBACK` |
| Transacción final | Hora, mismos IDs y aprobación para `COMMIT` |

Registrar cada candidato por separado:

| Entidad | UUID exacto | Motivo | Conteos de relaciones | Decisión |
| --- | --- | --- | --- | --- |
| Ejemplo: paciente | `UUID_REVISADO` | Dato QA confirmado | citas: 0; expediente: 0; planes: 0; laboratorio: 0 | conservar / eliminar |

`UUID_REVISADO` es un marcador documental, no un valor ejecutable. La tabla final debe contener UUIDs reales obtenidos exclusivamente de las consultas de lectura de este runbook.

## 2. Identificación y vista previa

Ejecutar solo consultas de lectura. Sustituir `:clinic_id` por el UUID confirmado.

```sql
SELECT id, code, name, description, "isSystem", "isActive", "createdAt"
FROM roles
WHERE code = 'karma' OR name ILIKE '%310314%';

SELECT id, "clinicId", "firstName", "lastName", email, phone, "createdAt"
FROM patients
WHERE "clinicId" = :clinic_id
  AND (
    (lower("firstName") = 'jose' AND lower("lastName") = 'ortiz')
    OR (lower("firstName") = 'hola' AND lower("lastName") = 'hola')
  );

SELECT id, "clinicId", code, name, "categoryId", "currentStock", "createdAt"
FROM inventory_items
WHERE "clinicId" = :clinic_id AND code IN ('T1', 'TEST-FULL');

SELECT id, "clinicId", name, "isActive", "createdAt"
FROM inventory_categories
WHERE "clinicId" = :clinic_id AND name = 'PruebaX';

SELECT id, "clinicId", "patientId", "staffId", "startAt", "endAt", status,
       reason, "createdById", "createdAt"
FROM appointments
WHERE "clinicId" = :clinic_id
  AND ("startAt" AT TIME ZONE 'America/Mexico_City')::time
      BETWEEN time '03:55' AND time '04:05';
```

Para cada candidato, revisar todas las relaciones antes de aprobarlo:

```sql
-- Repetir con cada UUID candidato; no usar coincidencias por nombre en DELETE.
SELECT * FROM user_roles WHERE "roleId" = :role_id;
SELECT * FROM role_permissions WHERE "roleId" = :role_id;

SELECT * FROM appointments WHERE "patientId" = :patient_id;
SELECT * FROM clinical_records WHERE "patientId" = :patient_id;
SELECT * FROM treatment_plans WHERE "patientId" = :patient_id;
SELECT * FROM laboratory_orders WHERE "patientId" = :patient_id;

SELECT * FROM inventory_movements WHERE "inventoryItemId" = :item_id;
SELECT * FROM inventory_batches WHERE "inventoryItemId" = :item_id;
SELECT * FROM inventory_items WHERE "categoryId" = :category_id;
```

Adjuntar al ticket los IDs exactos, conteos y relaciones. Si una fila tiene actividad clínica u operativa legítima, detener la limpieza y escalarla para revisión.

## 3. Eliminación transaccional por IDs aprobados

La lista siguiente es una plantilla. Debe llenarse únicamente con UUIDs revisados en el paso anterior. `ROLLBACK` es el valor inicial intencional.

```sql
BEGIN;

CREATE TEMP TABLE qa_roles(id uuid PRIMARY KEY);
CREATE TEMP TABLE qa_patients(id uuid PRIMARY KEY);
CREATE TEMP TABLE qa_appointments(id uuid PRIMARY KEY);
CREATE TEMP TABLE qa_inventory_items(id uuid PRIMARY KEY);
CREATE TEMP TABLE qa_inventory_categories(id uuid PRIMARY KEY);

-- INSERT INTO qa_roles VALUES ('uuid-confirmado');
-- INSERT INTO qa_patients VALUES ('uuid-confirmado');
-- INSERT INTO qa_appointments VALUES ('uuid-confirmado');
-- INSERT INTO qa_inventory_items VALUES ('uuid-confirmado');
-- INSERT INTO qa_inventory_categories VALUES ('uuid-confirmado');

-- Vista previa final dentro de la misma transacción.
SELECT 'roles' AS entity, count(*) FROM roles WHERE id IN (SELECT id FROM qa_roles)
UNION ALL SELECT 'patients', count(*) FROM patients WHERE id IN (SELECT id FROM qa_patients)
UNION ALL SELECT 'appointments', count(*) FROM appointments WHERE id IN (SELECT id FROM qa_appointments)
UNION ALL SELECT 'inventory_items', count(*) FROM inventory_items WHERE id IN (SELECT id FROM qa_inventory_items)
UNION ALL SELECT 'inventory_categories', count(*) FROM inventory_categories WHERE id IN (SELECT id FROM qa_inventory_categories);

-- Eliminar primero relaciones aprobadas. No agregar CASCADE improvisado.
DELETE FROM user_roles WHERE "roleId" IN (SELECT id FROM qa_roles);
DELETE FROM role_permissions WHERE "roleId" IN (SELECT id FROM qa_roles);
DELETE FROM roles WHERE id IN (SELECT id FROM qa_roles) AND "isSystem" = false;

DELETE FROM appointments WHERE id IN (SELECT id FROM qa_appointments);

-- Los pacientes solo pueden borrarse cuando las consultas de relaciones dieron cero.
DELETE FROM patients WHERE id IN (SELECT id FROM qa_patients);

DELETE FROM inventory_batches WHERE "inventoryItemId" IN (SELECT id FROM qa_inventory_items);
DELETE FROM inventory_movements WHERE "inventoryItemId" IN (SELECT id FROM qa_inventory_items);
DELETE FROM inventory_items WHERE id IN (SELECT id FROM qa_inventory_items);
DELETE FROM inventory_categories
WHERE id IN (SELECT id FROM qa_inventory_categories)
  AND NOT EXISTS (
    SELECT 1 FROM inventory_items
    WHERE "categoryId" = inventory_categories.id
  );

-- Confirmar conteos y revisar visualmente antes de cambiar ROLLBACK por COMMIT.
SELECT id FROM roles WHERE id IN (SELECT id FROM qa_roles)
UNION ALL SELECT id FROM patients WHERE id IN (SELECT id FROM qa_patients)
UNION ALL SELECT id FROM appointments WHERE id IN (SELECT id FROM qa_appointments)
UNION ALL SELECT id FROM inventory_items WHERE id IN (SELECT id FROM qa_inventory_items)
UNION ALL SELECT id FROM inventory_categories WHERE id IN (SELECT id FROM qa_inventory_categories);

ROLLBACK;
```

Solo después de una segunda revisión por otra persona se repite la transacción con los mismos IDs y se sustituye `ROLLBACK` por `COMMIT`.

Guardar tanto la salida del ensayo con `ROLLBACK` como la salida de la transacción aprobada. Si los IDs o los conteos cambian entre ambas ejecuciones, no hacer `COMMIT`: reiniciar la revisión desde el paso 2.

## 4. Verificación posterior

- Confirmar que el rol y las filas aprobadas ya no aparecen por ID.
- Ejecutar smoke tests de accesos, pacientes, agenda, inventario y laboratorio.
- Verificar en `America/Mexico_City` que las citas conservadas muestran la hora esperada; una cita a las 04:00 no debe borrarse hasta demostrar que es un dato de prueba y no una conversión legítima de zona horaria.
- Revisar logs GraphQL/HTTP y guardar conteos posteriores en el ticket.
- Mantener el backup durante el periodo de retención acordado.
