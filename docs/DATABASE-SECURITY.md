# Supabase Database Security Audit

## Overview

This document records the database security checks performed for the IntentFlow AI project.

The audit covers Row Level Security (RLS), table access policies, workflow approval functions, function execution permissions, and table-level privileges.

## 1. Row Level Security

RLS is enabled on all three inspected application tables.

| Table | RLS |
|---|---|
| `public.orders` | Enabled |
| `public.failed_payments` | Enabled |
| `public.workflow_approvals` | Enabled |

## 2. RLS Policies

Five policies were inspected.

| Table | Operation | Policy condition |
|---|---|---|
| `orders` | SELECT | `auth.uid() = user_id` |
| `orders` | UPDATE | `auth.uid() = user_id` |
| `failed_payments` | SELECT | `auth.uid() = user_id` |
| `workflow_approvals` | INSERT | `auth.uid() = user_id AND status = 'pending'` |
| `workflow_approvals` | SELECT | `auth.uid() = user_id` |

The orders UPDATE policy uses both `USING` and `WITH CHECK` to enforce user ownership.

No separate DELETE policies were visible during the inspection.

## 3. Workflow Approval Functions

Two PostgreSQL functions were inspected.

**`approve_workflow_approval(p_approval_id uuid)`**

- Updates an approval to `approved`.
- Sets `approved_at` to the current timestamp.
- Checks the approval ID, authenticated user's ID, and pending status.
- Raises an exception if no matching pending approval is found.

**`reject_workflow_approval(p_approval_id uuid)`**

- Updates an approval to `rejected`.
- Checks the approval ID, authenticated user's ID, and pending status.
- Raises an exception if no matching pending approval is found.

Both functions use `SECURITY DEFINER`, are owned by `postgres`, and have an explicitly configured empty `search_path`.

## 4. Function Execution Permissions

Execution permissions were checked for both functions.

| Function | anon | authenticated |
|---|---|---|
| `approve_workflow_approval` | Denied | Allowed |
| `reject_workflow_approval` | Denied | Allowed |

Public and anonymous execution access was revoked from the rejection function.

```sql
REVOKE EXECUTE
ON FUNCTION public.reject_workflow_approval(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE
ON FUNCTION public.reject_workflow_approval(uuid)
TO authenticated;
```

Both functions were verified to have an empty `search_path`.

The rejection function was updated using:

```sql
ALTER FUNCTION public.reject_workflow_approval(uuid)
SET search_path = '';
```

## 5. Application-Level Observations

- The application uses Supabase SSR for server-side authentication.
- The server client uses the publishable key and session cookies.
- The workflow data source queries orders and failed payments without explicit `user_id` filters in application queries.
- These queries rely on database RLS policies for user-level data isolation.
- The order status update query also relies on RLS for user-level authorization.

## 6. Table Privilege Hardening

An audit identified unnecessary table-level privileges assigned to the `anon` and `authenticated` roles.

The following privileges were revoked from both roles on all three application tables:

- `TRUNCATE`
- `TRIGGER`
- `REFERENCES`

Tables inspected:

- `public.orders`
- `public.failed_payments`
- `public.workflow_approvals`

The following SQL was executed:

```sql
REVOKE TRUNCATE, TRIGGER, REFERENCES
ON TABLE
    public.orders,
    public.failed_payments,
    public.workflow_approvals
FROM anon, authenticated;
```

## 7. Permission Verification

After the changes, the following checks were performed.

**Unnecessary privileges**

| Privilege | anon | authenticated |
|---|---|---|
| Orders TRUNCATE | false | false |
| Failed payments TRUNCATE | false | false |
| Workflow approvals TRUNCATE | false | false |
| Orders TRIGGER | false | false |

**Required application permissions**

| Permission | authenticated | anon |
|---|---|---|
| Orders SELECT | true | false |
| Orders UPDATE | true | false |
| Failed payments SELECT | true | false |
| Workflow approvals SELECT | true | false |
| Workflow approvals INSERT | true | false |

## 8. Verification Summary

The following checks were performed manually through the Supabase Dashboard and SQL Editor:

- Verified RLS was enabled on all three inspected application tables.
- Reviewed all five visible RLS policies and their conditions.
- Reviewed both workflow approval function definitions.
- Verified function ownership and `SECURITY DEFINER` settings.
- Verified both functions have an empty `search_path`.
- Checked function execution permissions for `anon` and `authenticated`.
- Revoked public and anonymous execution access to the rejection function.
- Revoked unnecessary table-level privileges from `anon` and `authenticated`.
- Verified the checked unnecessary privileges were removed.
- Verified the inspected application permissions remained available to authenticated users.

## 9. Remaining Security Checks

- Review other database functions used by the application.
- Perform access-isolation tests using separate authenticated user accounts.
- Review additional database tables and policies if they are introduced.
- Consider adding reproducible SQL migration files to version control.

## 10. Audit Scope and Limitations

This document records the checks performed during this review. It is not a complete security certification or a substitute for testing database access using separate user accounts.

The inspected database policy, function, and privilege changes were applied directly through the Supabase Dashboard or SQL Editor. They are not currently represented as version-controlled SQL migrations in this repository.