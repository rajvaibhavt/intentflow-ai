# IntentFlow AI

**Turn natural language into actionable business workflows.**

IntentFlow AI is an AI-powered business workflow automation platform that allows users to manage orders, monitor payment activity, generate business reports, and execute workflows using natural-language instructions.

The platform combines workflow planning, structured action execution, approval handling, and Supabase integration to simplify business operations.

**Live Demo:** https://intentflow-ai.vercel.app

---

## Overview

Business operations often involve repetitive tasks such as finding orders, checking failed payments, preparing reports, and updating order statuses.

IntentFlow AI provides a unified workspace where users can describe what they want to accomplish in natural language. The application translates supported requests into structured workflows and executes the corresponding actions.

## Features

### 1. Dashboard
- Business workspace overview.
- Workflow activity and execution statistics.
- Quick access to important business modules.

### 2. Order Management
- View and monitor business orders.
- Filter and search order information.
- Track order statuses.

### 3. Payment Monitoring
- Monitor failed payment records.
- View payment failure information.
- Analyze payment activity.

### 4. AI Workflow Automation
- Create workflows using natural-language prompts.
- Convert supported requests into structured actions.
- Execute workflow actions through dedicated handlers.
- Track action execution results.

### 5. Approval Management
- Identify actions that require approval.
- Store pending workflow approvals.
- Separate read-only operations from business-data changes.

### 6. Business Reports
- Generate orders, payments, and operations reports.
- Select reporting date ranges.
- Save generated reports in Supabase.
- View previously generated reports.
- Open saved report details.
- Delete saved reports.
- Export reports as structured CSV files.

### 7. Activity History
- Review workflow activity and execution records.

### 8. Authentication and Security
- Supabase authentication.
- Server-side session handling.
- Row Level Security (RLS) for protected database records.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, Next.js 16 |
| Language | TypeScript |
| Styling | CSS |
| Database | Supabase |
| Authentication | Supabase Auth |
| Backend | Next.js Route Handlers |
| Validation | Zod |
| Icons | Lucide React |
| Testing | Vitest |
| Code Quality | ESLint |
| Deployment | Vercel |

---

## Architecture

IntentFlow AI follows a modular application architecture.

```text
User
  |
  v
Next.js Application
  |
  +---- Dashboard and Business Modules
  |
  +---- AI Workflow Interface
  |        |
  |        v
  |    Workflow Planner
  |        |
  |        v
  |    Workflow Executor
  |        |
  |        v
  |    Workflow Handlers
  |
  +---- Next.js API Routes
  |
  v
Supabase
  |
  +---- Authentication
  +---- PostgreSQL Database
  +---- Row Level Security
```

### Workflow Execution

1. The user enters a natural-language instruction.
2. The workflow planner interprets the supported request.
3. A structured workflow is created.
4. The workflow executor processes its actions.
5. Dedicated handlers perform the corresponding operations.
6. Approval requirements are handled separately.
7. Execution results are returned to the application.

---

## Project Structure

```text
intentflow-ai/
|
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── reports/
│   │   │   └── workflows/
│   │   ├── reports/
│   │   ├── activity/
│   │   ├── orders/
│   │   ├── payments/
│   │   └── ...
│   │
│   ├── features/
│   │   └── execution/
│   │
│   ├── lib/
│   │   ├── services/
│   │   ├── supabase/
│   │   └── validation/
│   │
│   ├── components/
│   ├── hooks/
│   ├── services/
│   └── types/
│
├── supabase/
│   └── migrations/
│
├── public/
├── package.json
├── package-lock.json
├── README.md
└── ...
```

*The structure above highlights the main application areas; it is not an exhaustive listing of every project file.*

---

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js (compatible with your Next.js version)
- npm
- Git
- A Supabase project

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/intentflow-ai.git
cd intentflow-ai
```

Replace `YOUR_USERNAME` with your actual GitHub username.

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root.

Add the following variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Get these values from your Supabase project settings.

**Important:**
- Never commit `.env.local`.
- Never expose Supabase secret keys or service-role credentials.
- Use the publishable key for the browser-facing Supabase configuration.

### 4. Configure Supabase

Create a Supabase project and configure the database.

The application uses Supabase for:

- User authentication.
- Orders and payment records.
- Workflow approvals.
- Generated report persistence.

Apply the SQL migration files available in:

```text
supabase/migrations/
```

Enable and verify the required Row Level Security policies.

### 5. Start the Development Server

```bash
npm run dev
```

Open:

http://localhost:3000

---

## Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run automated tests |

---

## Example AI Workflow Prompts

Try these prompts in the AI Workflows section:

**Find Orders**
```text
Find all pending orders
```

**Payment Monitoring**
```text
Find failed payments from the last 7 days
```

**Generate Orders Report**
```text
Generate an orders report for the last 7 days
```

**Generate Payments Report**
```text
Generate a failed payments report for the last 30 days
```

**Generate Operations Report**
```text
Generate a complete operations report for the last 7 days
```

**Update Order Status**
```text
Update order status
```

The application supports structured workflow actions and approval requirements according to its configured workflow handlers.

---

## Report Management

The Reports module provides:

- Date-range-based business reporting.
- Report generation through AI workflows.
- Persistent report storage.
- Saved report history.
- Saved report viewing.
- Secure report deletion.
- CSV export compatible with spreadsheet applications.

Generated reports are stored in the `generated_reports` Supabase table.

---

## Testing

Run the automated test suite:

```bash
npm test
```

Check TypeScript:

```bash
npx tsc --noEmit
```

Create a production build:

```bash
npm run build
```

---

## Deployment

IntentFlow AI is deployed using Vercel.

For your own deployment:

1. Import the GitHub repository into Vercel.
2. Configure the required Supabase environment variables.
3. Verify that the Supabase database migrations have been applied.
4. Deploy the application.
5. Verify authentication, workflow execution, and report functionality.

**Live Application:** https://intentflow-ai.vercel.app

---

## Security Considerations

- Supabase authentication is used for user sessions.
- Protected database operations use Row Level Security.
- Server-side authentication is checked in protected API routes.
- Report access and deletion are restricted through database policies.
- Environment secrets must remain outside version control.

---

## Future Improvements

Potential areas for further development:

- Richer report visualizations.
- More advanced workflow capabilities.
- Additional business integrations.
- Improved workflow analytics.
- More comprehensive export formats.
- Expanded automated and integration testing.

---

## Author

**IntentFlow AI**

Developed as a Web Development hackathon project focused on natural-language business workflow automation.

---

## License

No license has currently been specified for this project. All rights are reserved by the repository owner unless a license is added.