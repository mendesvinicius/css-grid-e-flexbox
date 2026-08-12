# Ambiente local de desenvolvimento (us-004)

Sobe **frontend + backend + PostgreSQL** com um unico comando, para validar o
fluxo de login ponta a ponta.

## Pre-requisitos
- Docker + Docker Compose
- Clonar o backend ao lado deste repositorio:

```
.
├── css-grid-e-flexbox   (este repo — frontend + docker-compose unificado)
└── api-student          (backend — clonar de mendesvinicius/api-student)
```

> O backend `api-student` JA possui seu proprio `docker-compose.yml`. Este
> compose unificado NAO o sobrescreve; apenas orquestra o backend a partir do
> codigo-fonte (build context `../api-student`) junto do frontend.

## Subir tudo

```bash
cp .env.example .env   # opcional; ha defaults
docker compose up --build
```

## Servicos e portas
| Servico  | Porta local | Descricao                    |
|----------|-------------|------------------------------|
| frontend | 8080        | nginx servindo os estaticos  |
| backend  | 8000        | API GraphQL (Apollo)         |
| db       | 5432        | PostgreSQL                   |

- Tela de login: http://localhost:8080/login.html
- API GraphQL:   http://localhost:8000/

## Falhas visiveis
Cada servico define `healthcheck` e as dependencias usam
`depends_on: condition: service_healthy`, de modo que uma falha de subida
(porta em uso, dependencia indisponivel) aparece claramente na saida de
`docker compose up` (estado `unhealthy`/`exited`).
