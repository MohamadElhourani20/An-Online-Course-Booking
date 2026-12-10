# Technology stack

```mermaid
flowchart TB
    subgraph FE["Frontend"]
        direction LR
        A1[React 19] --- A2[TypeScript 5.9] --- A3[Vite 8] --- A4[Tailwind CSS 4]
        A5[React Router 8] --- A6[Axios] --- A7[react-hook-form + zod] --- A8[lucide-react]
    end
    subgraph BE["Backend"]
        direction LR
        B1[PHP 8.2] --- B2[Laravel 12] --- B3[Laravel Sanctum 4] --- B4[Eloquent ORM]
        B5[Form Requests] --- B6[Policies] --- B7[Migrations / Seeders / Factories]
    end
    subgraph DBL["Data"]
        C1[(MySQL-compatible<br/>MariaDB 10.4 in dev)]
    end
    subgraph QA["Quality tooling"]
        direction LR
        D1[PHPUnit 11] --- D2[Vitest + Testing Library] --- D3[Playwright] --- D4[ESLint + Prettier] --- D5[Laravel Pint]
    end
    FE --> BE --> DBL
    QA -.-> FE
    QA -.-> BE
```
