# Rentabilidades de periodos naturales

## Motivo del cambio

El mapa de calor calculaba las rentabilidades mensuales y anuales dividiendo la
última observación del periodo entre la primera observación del mismo periodo.
Ese criterio omitía el movimiento entre el cierre del periodo anterior y la
primera valoración del nuevo periodo.

Desde este cambio, la rentabilidad de un periodo natural se calcula como:

```text
última observación perteneciente al periodo
------------------------------------------------ - 1
última observación anterior al inicio del periodo
```

No se exige que las observaciones coincidan con el último día natural del mes o
del año. Si no existe una observación anterior al inicio, el periodo se omite y
se muestra vacío.

## Implementación

`calendarPeriodReturns(data, periodKey)` centraliza el cálculo empleado por
`monthlyReturns(data)` y `yearlyReturns(data)`:

1. Valida, ordena y deduplica las observaciones por fecha.
2. Conserva el último valor recibido para una fecha duplicada.
3. Registra como base del periodo el último valor del periodo precedente.
4. Conserva como cierre la última observación disponible del periodo.
5. Solo emite una rentabilidad cuando existe una base anterior.

Esto corrige conjuntamente el mapa mensual, la columna anual, el porcentaje de
meses positivos, el mejor y peor mes, el mejor y peor año y el PDF impreso,
porque todos consumen las mismas funciones.

## Caso sintético de regresión

Con la serie indicada en la incidencia se obtienen:

| Periodo | Base | Cierre | Rentabilidad |
| --- | ---: | ---: | ---: |
| Enero 2024 | 100,00 | 121,00 | 21,00 % |
| Febrero 2024 | 121,00 | 119,79 | -1,00 % |
| Año 2024 | 100,00 | 133,10 | 33,10 % |
| Enero 2025 | 133,10 | 159,72 | 20,00 % |
| Año 2023 | — | 100,00 | Vacío |

## Comprobación real: LU0370038167

Para Goldman Sachs Alternative Beta P Cap EUR se contrastaron los cierres de
años naturales de forma independiente:

| Año | Observación inicial | Observación final | Cálculo | Resultado |
| --- | --- | --- | --- | ---: |
| 2023 | 30/12/2022 · 482,59 | 29/12/2023 · 505,28 | 505,28 / 482,59 - 1 | 4,7017 % |
| 2024 | 29/12/2023 · 505,28 | 31/12/2024 · 577,90 | 577,90 / 505,28 - 1 | 14,3722 % |

Los resultados redondean a 4,70 % y 14,37 %, respectivamente, en línea con las
rentabilidades de años naturales publicadas por boerse.de y Boursorama. Finect
identifica la misma clase e ISIN y declara Morningstar como proveedor de datos,
aunque su página pública no expone actualmente la tabla histórica anual.

Fuentes consultadas el 12/12/2026:

- https://www.boerse.de/historische-kurse/Goldman-Sachs-Alternative-Beta-P-Cap-EUR/LU0370038167
- https://www.boursorama.com/bourse/opcvm/cours/performances-risques/0P0000GB00/
- https://www.finect.com/fondos-inversion/LU0370038167-Nn_l_alternative_beta_p_cap_eur

## Pruebas

`tests/calendar-period-returns.test.js` cubre:

- la serie sintética completa;
- el salto entre viernes de fin de mes y lunes;
- festivos en los límites del año;
- meses con una única observación;
- series que comienzan a mitad de mes y de año;
- años bisiestos;
- entradas en orden descendente;
- el año actual incompleto;
- fechas duplicadas y ausencia de retornos dobles en los límites.

Ejecución:

```sh
node --test tests/calendar-period-returns.test.js
```

El cambio queda restringido a las rentabilidades de periodos naturales. No se
han modificado CAGR, volatilidad, Sharpe ni otras métricas; Sharpe continúa
calculándose como `(CAGR - tasa libre de riesgo) / volatilidad`.
