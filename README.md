# American Tower Web — Inferencia Distrital Multi-Modelo

Aplicación web estática (**Astro 5 + React 19 + shadcn/ui + Tailwind CSS v4 + Geist / Geist Pixel**) diseñada para ser publicada en **Amazon S3 + CloudFront** (`dist/`).

## Modelos Soportados (Spark MLlib)

| Modelo (`modelo`) | Integrante | Features requeridas |
| :--- | :--- | :--- |
| `gbt_regressor` | Eddu | 18 columnas (17 numéricas + `departamento`) |
| `glm_gamma_regressor` | Jeancarlo Morales Robles | 7 columnas numéricas puras de telemetría y estacionalidad |
| `huber_l2_interacciones` | Alba Malca | 21 columnas (19 numéricas + `departamento` + `vel_t`) |
| `elastic_net_regressor` | Cindy Montoya | 21 columnas (19 numéricas + `departamento` + `vel_t`) |

## Comandos

```bash
pnpm install
pnpm dev        # Desarrollo local en http://localhost:4321
pnpm typecheck  # Validación de tipos Astro + TypeScript
pnpm build      # Genera ./dist/ listo para Amazon S3 + CloudFront
pnpm preview    # Previsualiza el build estático
```

## Conexión con SageMaker Serverless

- Contrato HTTP compatible con `terraform/services/sagemaker/inference/serve.py` (`GET /ping` y `POST /invocations`).
- Configura `PUBLIC_INFERENCE_API_URL` en `.env` (apuntando a un proxy HTTP API Gateway / Lambda Function URL hacia `american-tower-dev-serverless-endpoint`, o a `http://localhost:8080/invocations`), o configúralo directamente en tiempo de ejecución desde el botón **Endpoint Live / Simulación Local**.
- Por defecto incluye un modo **Simulación local auditada** basado en las ecuaciones y coeficientes publicados en las notebooks 06–09 para probar el flujo completo sin encender el endpoint de SageMaker.

## Despliegue en S3 + CloudFront

```bash
pnpm build
aws s3 sync dist/ s3://<tu-bucket-web>/ --delete
aws cloudfront create-invalidation --distribution-id <ID> --paths "/*"
```
