# Supabase Database Security Audit

## Overview

This document records the database security checks performed for the IntentFlow AI project.

The audit focused on Row Level Security (RLS), table access policies, workflow approval functions, and function execution permissions.

## 1. Row Level Security (RLS)

RLS was verified as enabled on the following tables.

### `public.orders`

- **SELECT:** Users can read only their own orders.
- **UPDATE:** Users can update only their own orders.
- Both `USING` and `WITH CHECK` enforce `auth.uid() = user_id`.

### `public.failed_payments`

- **SELECT:** Users can read only their own failed payments.
- Policy condition: `auth.uid() = user_id`.

### `public.workflow_approvals`

- **INSERT:** Users can create their own pending workflow approvals.
- Policy condition: `auth.uid() = user_id AND status = 'pending'`.
- **SELECT:** Users can read only their own workflow approvals.
- Policy condition: `auth.uid() = user_id`.

No separate UPDATE or DELETE policies were visible during the inspection.

## 2. Workflow Approval Functions

Two PostgreSQL functions were inspected.

### `approve_workflow_approval(p_approval_id uuid)`

- Updates an approval to `approved`.
- Sets `approved_at` to the current timestamp.
- Checks the approval ID, authenticated user's ID, and pending status.
- Raises an exception if no matching pending approval is found.

### `reject_workflow_approval(p_approval_id uuid)`

- Updates an approval to `rejected`.
- Checks the approval ID, authenticated user's ID, and pending status.
- Raises an exception if no matching pending approval is found.

Both functions use `SECURITY DEFINER`. Their ownership and `search_path` configuration require a separate hardening review.

## 3. Function Execution Permissions

Execution permissions were checked for both functions.

| Function | anon | authenticated |
|---|---|---|
| approve_workflow_approval | Denied | Allowed |
| reject_workflow_approval | Denied | Allowed |

The following permission change was applied to the rejection function through the Supabase SQL Editor:

```sql
REVOKE EXECUTE
ON FUNCTION public.reject_workflow_approval(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE
ON FUNCTION public.reject_workflow_approval(uuid)
TO authenticated;
```

The permissions were rechecked after applying the change.

## 4. Application-Level Observations

- The application uses Supabase SSR for server-side authentication.
- The server client uses the publishable key and session cookies.
- The workflow data source queries orders and failed payments without explicit `user_id` filters in the application queries.
- These queries therefore rely on database RLS policies for user-level data isolation.
- The order status update query also relies on RLS for user-level authorization.

## 5. Verification Summary

The following checks were performed manually using the Supabase Dashboard and SQL Editor:

- Verified RLS was enabled on the inspected tables.
- Inspected SELECT, INSERT, and UPDATE policies visible for those tables.
- Reviewed the approval and rejection function logic.
- Checked `anon` and `authenticated` execution permissions.
- Revoked public and anonymous execution access to the rejection function.
- Rechecked function execution permissions after the change.

## 6. Remaining Security Checks

The following items still require verification:

- Review function ownership and `search_path` settings for both `SECURITY DEFINER` functions.
- Review all policies, including any additional policies not covered in this inspection.
- Verify other database tables and functions used by the application.
- Consider adding reproducible SQL migration files to version control.

## 7. Audit Scope and Limitations

This document records the checks performed during this review. It is not a complete security certification or a substitute for testing database access using separate user accounts.

The inspected database policy and permission changes were applied through the Supabase Dashboard or SQL Editor. They are not currently represented as version-controlled SQL migrations in this repository.

## 8. SECURITY DEFINER Function Hardening

Both workflow approval functions were reviewed and hardened.

| Setting | approve_workflow_approval | reject_workflow_approval |
|---|---|---|
| Owner | postgres | postgres |
| SECURITY DEFINER | true | true |
| search_path | Empty | Empty |

The rejection function was updated using:

ALTER FUNCTION public.reject_workflow_approval(uuid)
SET search_path = '';

The approval function already had an empty search_path.

Both functions use schema-qualified database object references and validate the authenticated user's ID and pending approval status.