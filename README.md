# Oculómica: extracción automatizada de parámetros vasculares y riesgo microvascular

Proyecto de la asignatura **Análisis y Procesado de Imágenes Clínicas**.
Autores: Miguel Ángel Amorós, Joel Gomaríz, Jorge Viudes y Francisco Vivancos.

La retina es el único lugar del cuerpo donde se ve la microcirculación sin procedimientos invasivos: basta una retinografía en color. Este proyecto construye un sistema reproducible que lleva una retinografía hasta **14 biomarcadores vasculares** y estudia si esos biomarcadores cambian con la gravedad de la **retinopatía diabética (RD)**.

![Pipeline implementado](memoria/figuras/fig_pipeline_implementado.png)

## Qué hace el sistema

1. **Preprocesado común:** detección del campo de visión (FOV), recorte y normalización del diámetro del FOV a 1024 px, canal verde con CLAHE y filtro de calidad. Al normalizar la escala, un modelo entrenado en un conjunto de datos se puede aplicar a otro.
2. **Segmentación de vasos:** U-Net entrenada en FIVES, comparada con el filtro clásico de Frangi.
3. **Arteria / vena:** U-Net de 3 clases (fondo, arteria, vena) con aprendizaje por transferencia desde la U-Net de vasos, más un **posproceso de coherencia por grafo**: cada segmento del árbol vascular recibe una sola clase y se regulariza con sus vecinos mediante la laplaciana del grafo.
4. **Disco óptico:** U-Net con control de plausibilidad y un respaldo clásico (brillo en CIELAB + convergencia de vasos).
5. **Biomarcadores:** tortuosidad (DM, SOAM), densidad, dimensión fractal, n.º de segmentos, calibres, CRAE, CRVE y AVR (zona B, fórmulas de Knudtson).
6. **Análisis clínico en EyePACS:** muestra equilibrada de 1500 pacientes (300 por grado, un ojo por paciente), estadística por grado y clasificación de RD referible.

## Resultados principales

| Experimento | Resultado |
|---|---|
| E1 · Segmentación de vasos (test FIVES, n = 200) | U-Net: Dice **0,892**, clDice 0,900; Frangi: Dice 0,439. La U-Net gana en las 200 imágenes (Wilcoxon p < 10⁻¹⁰) |
| E5 · Arteria / vena (test LES-AV, n = 4) | Exactitud A/V **0,898**; la coherencia por grafo reduce los cambios de clase espurios un **74,5 %** en FIVES (40/40 imágenes, p = 1,8·10⁻¹²) |
| E5 · Disco óptico (test SMDG, n = 466) | Dice mediano **0,957**; error del centro 3,7 % del radio |
| E4 · Fiabilidad de biomarcadores (ICC frente a la máscara manual) | Densidad 0,98, dimensión fractal 0,93 y n.º de segmentos 0,92; calibres y tortuosidad no alcanzan el criterio (ICC ≥ 0,75) |
| E6 · Biomarcadores frente al grado de RD (EyePACS, n = 1500) | 13 de 14 significativos (Kruskal-Wallis con Holm); mayor efecto en dimensión fractal (ε² = 0,24); el AVR no cambia |
| E8 · RD referible (grado ≥ 2) | AUC: biomarcadores 0,710; CNN (ResNet18) 0,929; combinación 0,930 |
| E9 · Interpretabilidad | La dimensión fractal domina la importancia por permutación; el Grad-CAM de la CNN se concentra en las lesiones |

Todos los valores proceden de los ficheros de `results/`. La memoria (`memoria/`) explica el detalle, las decisiones de diseño y las limitaciones.

## Estructura del repositorio

```
├── notebooks/     notebooks de Kaggle, en el orden del flujo de trabajo (ver tabla)
├── src/           código común: preprocesado, calidad, Frangi, U-Net, arteria/vena,
│                  coherencia por grafo, disco óptico, biomarcadores y pipeline completo
├── results/       resultados de todos los experimentos (CSV en formato largo y tablas resumen)
├── splits/        particiones usadas (FIVES, EyePACS por paciente, LES-AV, SMDG)
├── checkpoints/   historiales de entrenamiento (los pesos no se incluyen)
├── memoria/       memoria final en LaTeX (main.tex)
├── poster/        póster en PDF (versión estática y versión exportada de la web)
└── poster_web/    póster interactivo (React + Vite)
```

| Notebook | Contenido |
|---|---|
| `00_datos_particiones` | Carga de FIVES, EyePACS, DRIVE y CHASE_DB1; particiones (EyePACS por paciente) |
| `00b_filtro_calidad` | Métricas de calidad, calibración y comprobación de sesgo por grado |
| `01_unet_estandar_fives` | Entrenamiento de la U-Net de vasos |
| `02_inferencia_evaluacion` | Umbral en validación y evaluación en el test de FIVES |
| `03_arteria_vena` | U-Net de 3 clases en LES-AV |
| `03b_av_coherencia` | Coherencia arteria/vena por segmentos y grafo |
| `04_frangi_fives` | Selección de parámetros de Frangi y evaluación |
| `05_disco_optico` | U-Net de disco óptico en SMDG con respaldo clásico |
| `07_eyepacs_biomarcadores` | Muestra de 1500 imágenes y pipeline completo hasta los biomarcadores |
| `08_e4_icc_biomarcadores` | E4: ICC y Bland-Altman frente a la máscara manual |
| `09_cnn_gradcam` | E8/E9: CNN, combinación con biomarcadores y Grad-CAM |
| `calculos` | Biomarcadores y ejecución de AutoMorph |

## Datos

Los conjuntos de datos son públicos y **no se redistribuyen** en este repositorio; cada uno tiene su propia licencia.

- **FIVES** (800 retinografías con máscara de vasos): [versión de Kaggle usada](https://www.kaggle.com/datasets/nikitamanaenkov/fundus-image-dataset-for-vessel-segmentation).
- **EyePACS** (35.126 retinografías con grado de RD): [Diabetic Retinopathy (resized)](https://www.kaggle.com/datasets/tanlikesmath/diabetic-retinopathy-resized).
- **SMDG** (disco óptico; incluye LES-AV para arteria/vena).
- **DRIVE** y **CHASE_DB1** (test externo, preparado pero no evaluado).

## Cómo reproducir los experimentos

Los notebooks se ejecutaron en **Kaggle** con GPU T4. Para reproducirlos:

1. Añade los conjuntos de datos anteriores como *Input* del notebook.
2. Sube la carpeta `src/` (junto con `splits/`) como conjunto de datos de Kaggle; los notebooks la localizan solos dentro de `/kaggle/input`.
3. Ejecuta los notebooks en el orden de la tabla. Los entrenamientos (01, 03, 05) generan los pesos que usan los notebooks posteriores.

Para usar el código en local: `pip install -r requirements.txt`.

## Ver el póster web en local

El póster interactivo incluye gráficas con los datos reales, un comparador deslizante entre la retinografía y la máscara de la U-Net, el pipeline animado e imágenes ampliables.

Requisitos: [Node.js](https://nodejs.org/) 20.19 o superior.

```bash
cd poster_web
npm install --legacy-peer-deps
npm run dev
```

Después abre <http://localhost:3000> en el navegador.

- `npm install` necesita `--legacy-peer-deps` por un conflicto de versiones entre dependencias de desarrollo.
- Para una versión optimizada: `npm run build` y luego `npm run preview`.
- Los datos de las gráficas están en `poster_web/src/data/realData.ts` y se generan a partir de `results/` con `python make_poster_data.py ..` (ejecutado desde `poster_web/`).

Si solo quieres verlo sin instalar nada, está exportado en `poster/poster_web.pdf`.

## Memoria

La memoria final está en `memoria/`. Para compilarla, sube la carpeta a Overleaf (o usa una instalación local de LaTeX) con `main.tex` como fichero principal.

## Limitaciones

- El test de arteria/vena tiene solo 4 imágenes (LES-AV); por eso la coherencia se evaluó además en 40 imágenes de FIVES.
- En EyePACS no hay máscaras manuales: los biomarcadores salen de nuestras predicciones, y su fiabilidad se comprobó en FIVES (E4).
- Calibres y tortuosidad no son fiables con la segmentación actual, lo que también afecta al AVR.
- El estudio es transversal: muestra asociación con el grado de RD, no causalidad.
- El test externo en DRIVE/CHASE_DB1 (E3) y la comparación con AutoMorph en EyePACS (E7) quedan como trabajo futuro.

Prototipo académico de investigación, **no apto para uso diagnóstico**.
